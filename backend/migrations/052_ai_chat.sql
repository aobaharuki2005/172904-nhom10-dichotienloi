CREATE TABLE mealplan.ai_chat_quotas (
 user_id uuid NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
 day date NOT NULL,
 accepted integer NOT NULL CHECK(accepted BETWEEN 1 AND 50),
 PRIMARY KEY(user_id,day)
);
