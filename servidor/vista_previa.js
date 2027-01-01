// Solo para la vista previa de Cloudflare de esta rama (ver wrangler.jsonc): sirve la carpeta game/.
export default { fetch: (pedido, env) => env.JUEGO.fetch(pedido) };
