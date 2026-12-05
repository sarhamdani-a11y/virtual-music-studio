/** Password policy constants, shared by client forms and server validation (no dependencies). */
export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 72; // bcrypt's effective limit, used by Supabase Auth.
