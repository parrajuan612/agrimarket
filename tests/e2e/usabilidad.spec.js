/* Mejoras de usabilidad H1–H8 (SDD §7). */
import { test, expect } from '@playwright/test';
import { ingresar, reiniciar } from './ayudas.js';

const LAURA = '3105551234';
const JOSE = '3105550101';

test.beforeEach(({ request }) => reiniciar(request));
