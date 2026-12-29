/* Ayudante de pdf.js servido desde el mismo sitio: la política de seguridad no deja crear el worker desde un «blob:»
   (que es lo que hace pdf.js cuando el script está en otro dominio). */
importScripts('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js');
