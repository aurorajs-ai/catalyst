-- The avatar becomes an inline data URI (PNG/JPEG/WebP). Older values were URLs or paths with no
-- write path behind them, so anything that is not such a data URI is dropped to NULL.
ALTER TABLE "iam_user" ALTER COLUMN "avatar" SET DATA TYPE text USING CASE WHEN "avatar" ~ '^data:image/(png|jpeg|webp);base64,' THEN "avatar"::text ELSE NULL END;
