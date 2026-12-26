BEGIN;

UPDATE "form_version" AS fv
SET "schema_snapshot" = CASE
    WHEN jsonb_typeof(fv."schema_snapshot") = 'object'
        THEN fv."schema_snapshot"
    ELSE
        jsonb_build_object(
        'schemaVersion', 1,
        'uid', fv."uid",
        'version', fv."version_no",
        'questions',
        COALESCE(
            (
                SELECT jsonb_agg(
                    jsonb_build_object(
                        'uid', question."uid",
                        'type', question."type",
                        'sort_order', question."sort_order",
                        'required', question."required",
                        'settings', question."settings",
                        'created_at', question."created_at",
                        'updated_at', question."updated_at",
                        'translations',
                        COALESCE(
                            (
                                SELECT jsonb_agg(
                                    jsonb_build_object(
                                        'uid', translation."uid",
                                        'locale', translation."locale",
                                        'label', translation."label",
                                        'help_text', translation."help_text",
                                        'created_at', translation."created_at",
                                        'updated_at', translation."updated_at"
                                    )
                                    ORDER BY translation."locale"
                                )
                                FROM "form_question_translation" AS translation
                                WHERE translation."form_question_uid" = question."uid"
                            ),
                            '[]'::jsonb
                        ),
                        'options',
                        COALESCE(
                            (
                                SELECT jsonb_agg(
                                    jsonb_build_object(
                                        'uid', option_row."uid",
                                        'value', option_row."value",
                                        'sort_order', option_row."sort_order",
                                        'translations',
                                        COALESCE(
                                            (
                                                SELECT jsonb_agg(
                                                    jsonb_build_object(
                                                        'uid', option_translation."uid",
                                                        'locale', option_translation."locale",
                                                        'label', option_translation."label"
                                                    )
                                                    ORDER BY option_translation."locale"
                                                )
                                                FROM "form_question_option_translation" AS option_translation
                                                WHERE option_translation."option_uid" = option_row."uid"
                                            ),
                                            '[]'::jsonb
                                        )
                                    )
                                    ORDER BY option_row."sort_order"
                                )
                                FROM "form_question_option" AS option_row
                                WHERE option_row."form_question_uid" = question."uid"
                            ),
                            '[]'::jsonb
                        ),
                        'screening_rules',
                        COALESCE(
                            (
                                SELECT jsonb_agg(
                                    jsonb_build_object(
                                        'uid', rule."uid",
                                        'condition_expr', rule."condition_expr",
                                        'action', rule."action",
                                        'priority', rule."priority",
                                        'is_active', rule."is_active",
                                        'audit_note', rule."audit_note",
                                        'created_by', rule."created_by",
                                        'created_by_user_type', rule."created_by_user_type",
                                        'created_at', rule."created_at",
                                        'updated_at', rule."updated_at"
                                    )
                                    ORDER BY rule."priority"
                                )
                                FROM "form_screening_rule" AS rule
                                WHERE rule."form_question_uid" = question."uid"
                            ),
                            '[]'::jsonb
                        )
                    )
                    ORDER BY question."sort_order"
                )
                FROM "form_question" AS question
                WHERE question."form_version_uid" = fv."uid"
            ),
            '[]'::jsonb
        )
        )
END;

ALTER TABLE "form_version"
    ALTER COLUMN "schema_snapshot" SET NOT NULL;

ALTER TABLE "form_answer"
    DROP CONSTRAINT "form_answer_question_uid_fkey";

DROP TABLE "form_question_option_translation";
DROP TABLE "form_question_option";
DROP TABLE "form_question_translation";
DROP TABLE "form_screening_rule";
DROP TABLE "form_question";

DROP TYPE "FormQuestionType";

COMMIT;
