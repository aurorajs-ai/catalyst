-- No flow ever wrote a usable second-factor secret and any stored value is unencrypted (it would not decrypt); a flag set without a secret would lock its user out. Reset every row to "no second factor".
UPDATE "iam_user" SET "is_two_factor_authentication_enabled" = false, "two_factor_authentication_secret" = NULL;
