import { crearApp } from './app.js';

const puerto = Number(process.env.PORT) || 3000;
crearApp().listen(puerto, () => console.log(`AgriMarket en http://localhost:${puerto}`));
