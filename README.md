# Claro — informe financiero

Prototipo React + TypeScript con un backend Java 25 / Spring Boot y Gradle. No usa base de datos.

## Ejecutar en Windows

1. Iniciar el backend:

   ```powershell
   Set-Location backend
   .\gradlew.bat bootRun
   ```

2. En otra terminal, iniciar el frontend:

   ```powershell
   npm install
   npm run dev
   ```

El frontend envía las consultas al backend Java en el puerto `8080`. En desarrollo, Vite redirige `/api` al backend.

## Despliegue de demostración

- **Render:** crea un Web Service desde este repositorio, con `backend` como directorio raíz y runtime Docker. Render asigna el puerto mediante `PORT`.
- **Vercel:** importa el repositorio como proyecto Vite desde la raíz; usa `npm run build` y `dist` como directorio de salida.
- En Render, define `CORS_ALLOWED_ORIGIN` con el origen exacto del frontend publicado en Vercel, por ejemplo `https://claro.vercel.app`.
- En Vercel, define `VITE_API_BASE_URL` con la URL pública del backend de Render, sin una barra final.
- Después de definir las variables, vuelve a desplegar ambos servicios. `VITE_API_BASE_URL` es configuración pública del frontend; no guardes secretos en variables `VITE_*`.

Los servicios gratuitos pueden dormir por inactividad; la primera consulta puede tardar mientras el backend vuelve a iniciarse.

## Integración disponible

- `GET /api/deudas/{identificacion}` consulta la deuda del último período en la Central de Deudores del BCRA.
- `GET /api/deudas/historicas/{identificacion}` consulta los períodos históricos informados por el BCRA.
- `GET /api/cheques/{identificacion}` consulta `GET https://api.bcra.gob.ar/centraldedeudores/v1.0/Deudas/ChequesRechazados/{identificacion}`.
- `GET /api/cheques/denunciados/entidades` obtiene el catálogo oficial de entidades de Cheques v1.0.
- `GET /api/cheques/denunciados/{codigoEntidad}/{numeroCheque}` consulta manualmente un cheque en `GET https://api.bcra.gob.ar/cheques/v1.0/denunciados/{codigoEntidad}/{numeroCheque}`.
- Las consultas se realizan desde el backend Java al BCRA. El informe muestra entidades, períodos, montos, situaciones, observaciones y cheques rechazados según las respuestas recibidas.
- La búsqueda manual de cheques denunciados usa el catálogo oficial por denominación y número de cheque; es independiente de la consulta de cheques rechazados. El BCRA puede informar sucursal, cuenta, causal y fecha de procesamiento, pero no la identidad del titular. Un HTTP 404 se presenta como ausencia de coincidencia.
- La API de cheques rechazados entrega identificadores de entidad que no tienen equivalencia publicada en el catálogo de Cheques v1.0; por eso el informe no infiere una denominación bancaria para esos registros.
- Los montos de deuda de Central de Deudores llegan en miles de pesos y se convierten a pesos argentinos para su visualización. Los montos de cheques rechazados se muestran en la unidad devuelta por su endpoint.
- El CUIT se envía al BCRA para realizar las consultas. No se guardan las respuestas en una base de datos.

## Pruebas

```powershell
Set-Location backend
.\gradlew.bat test
```

```powershell
npm run build
npm run lint
```
