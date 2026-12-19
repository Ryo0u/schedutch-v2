-- 自動削除の保持期間を DB の 1 か所に集約し、回答者ありの保持期間を 30 日 → 60 日に延ばす。
--
-- 背景: 保持期間が delete_expired_events() の interval とフロント（deletion.ts の定数）に
-- 二重定義されており、変えるたびに両方を直す必要があった。「削除予定日時」を返す関数を
-- DB に 1 つ置き、削除判定（delete_expired_events）と画面表示（get_event の
-- scheduled_deletion_at）の両方がそれを参照する形にして、ずれる経路をなくす。
--
-- 削除予定日時:
--   - 回答者ゼロ : events.created_at + 60 日
--   - 回答者あり : max(users.updated_at) + 60 日（最終アクティビティ基準）
-- 保持期間を延ばすだけなので、既存イベントが新たに削除対象になることはない。

-- event_scheduled_deletion_at ----------------------------------------------
-- 保持期間の唯一の定義。内部用なので anon/authenticated/service_role からは直接呼ばせない
-- （呼び出し元の SECURITY DEFINER 関数は所有者権限で実行されるため、grant 不要）。
create or replace function "public"."event_scheduled_deletion_at"("p_event_id" uuid)
returns timestamp with time zone
    language sql stable
    set search_path to 'public'
    as $$
  select coalesce(
    (select max(u.updated_at) from public.users u where u.event_id = e.id) + interval '60 days',
    e.created_at + interval '60 days'
  )
  from public.events e
  where e.id = p_event_id;
$$;

revoke execute on function "public"."event_scheduled_deletion_at"(uuid) from public, anon, authenticated;

-- delete_expired_events: 判定を event_scheduled_deletion_at に委譲 ----------------
-- シグネチャと権限（service_role 限定）は変えない。
create or replace function "public"."delete_expired_events"()
returns integer
    language plpgsql security definer
    set search_path to 'public', 'extensions'
    as $$
declare
  v_deleted integer;
begin
  with expired as (
    delete from public.events e
    where public.event_scheduled_deletion_at(e.id) < now()
    returning 1
  )
  select count(*) into v_deleted from expired;
  return v_deleted;
end;
$$;

-- get_event: scheduled_deletion_at を追加（他は 20261027000000_read_via_rpc.sql のまま）--
create or replace function "public"."get_event"("p_event_id" uuid) returns json
    language plpgsql stable security definer
    set search_path to 'public', 'extensions'
    as $$
declare
  v_result json;
begin
  select json_build_object(
    'id', e.id,
    'title', e.title,
    'comment', e.comment,
    'created_at', e.created_at,
    'scheduled_deletion_at', public.event_scheduled_deletion_at(e.id),
    'candidates', coalesce((
      select json_agg(json_build_object(
        'id', c.id,
        'event_id', c.event_id,
        'start_time', c.start_time,
        'end_time', c.end_time,
        'index_number', c.index_number
      ) order by c.start_time)
      from public.candidates c
      where c.event_id = e.id
    ), '[]'::json),
    'users', coalesce((
      select json_agg(json_build_object(
        'id', u.id,
        'event_id', u.event_id,
        'name', u.name,
        'comment', u.comment,
        'created_at', u.created_at,
        'updated_at', u.updated_at,
        'responses', coalesce((
          select json_agg(json_build_object(
            'id', r.id,
            'user_id', r.user_id,
            'candidate_id', r.candidate_id,
            'status', r.status,
            'time', r.time
          ) order by r.time)
          from public.responses r
          where r.user_id = u.id
        ), '[]'::json)
      ) order by u.created_at)
      from public.users u
      where u.event_id = e.id
    ), '[]'::json)
  )
  into v_result
  from public.events e
  where e.id = p_event_id;

  if v_result is null then
    raise exception 'イベントが見つかりませんでした' using errcode = 'NTF01';
  end if;
  return v_result;
end;
$$;
