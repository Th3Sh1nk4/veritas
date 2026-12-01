/**
 * Traduce los errores de Supabase Auth a mensajes comprensibles en español.
 * Para no revelar si un correo está registrado, el acceso fallido usa siempre el mismo mensaje.
 */
export function authErrorMessage(error: { code?: string | undefined; message?: string; status?: number | undefined } | null | undefined): string {
  if (!error) return "Ha ocurrido un error inesperado. Inténtalo de nuevo.";
  const code = error.code ?? "";
  const message = (error.message ?? "").toLowerCase();

  if (code === "invalid_credentials" || message.includes("invalid login credentials"))
    return "El correo o la contraseña no son correctos.";
  if (code === "email_not_confirmed" || message.includes("email not confirmed"))
    return "Todavía no has confirmado tu correo. Revisa tu bandeja de entrada (y la carpeta de spam).";
  if (code === "weak_password" || message.includes("password should"))
    return "La contraseña es demasiado débil. Usa al menos 10 caracteres combinando letras y números.";
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit" || error.status === 429)
    return "Has hecho demasiados intentos seguidos. Espera unos minutos y vuelve a probar.";
  if (code === "user_already_exists" || message.includes("already registered"))
    return "Ya existe una cuenta con este correo. Prueba a entrar o a recuperar la contraseña.";
  if (code === "validation_failed" || message.includes("invalid email") || message.includes("unable to validate email"))
    return "El correo electrónico no es válido.";
  if (code === "same_password") return "La nueva contraseña debe ser distinta de la anterior.";
  if (message.includes("failed to fetch") || message.includes("network"))
    return "No hay conexión con el servidor. Comprueba tu conexión a Internet.";
  return "No se ha podido completar la operación. Inténtalo de nuevo en unos minutos.";
}
