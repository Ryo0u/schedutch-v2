-- イベントのタイトルの上限を 10 文字から 18 文字に広げる。
-- 上限はクライアントの TITLE_MAX_LENGTH（lib/validation.ts）と対応させること。
-- 既存行を検証しないのは元の制約（20261104000000_validate_rpc_inputs.sql）と同じ理由。
alter table "public"."events"
  drop constraint "events_title_length",
  add constraint "events_title_length" check (char_length(title) between 1 and 18) not valid;
