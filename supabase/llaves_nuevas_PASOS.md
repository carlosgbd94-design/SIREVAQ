# Anular la llave service_role filtrada (alerta #2 de GitHub)

Rama preparada: `llaves-nuevas` (copia en `.claude/wt_llaves`). Nada publicado ni desplegado todavía.

1. **Tú:** Supabase → Settings → API Keys → pestaña «Publishable and secret API keys». Copia la secret key `default` (si no existe, créala).
   En el SQL Editor, sin pegarla en ningún otro lado:
   `select vault.create_secret('<la llave sb_secret_...>', 'supabase_secret_key');`
2. **Claude:** desplegar las 12 funciones (verify_jwt = false, comparando antes con lo desplegado), correr
   `supabase/llaves_nuevas_cron.sql`, probar en modo de prueba y publicar la página.
3. **Tú (uno o dos días después, para que los teléfonos tomen la página nueva):** Settings → API Keys → desactivar las llaves legacy `anon` y `service_role`.
4. **Tú:** Settings → JWT Keys → «Migrate JWT secret» → «Rotate keys». Pasada 1 h 15 min, «Revoke» el secreto legacy.
   Este paso es el que anula la llave filtrada. Después cierra la alerta en GitHub como «Revoked».
