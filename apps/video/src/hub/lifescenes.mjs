// Scenes for the everyday-life courses, keyed "<lesson id>.<scene number>"; drawn by web.jsx like Web Basics.
import { AIE } from './life-aie.mjs';
import { PMS } from './life-pms.mjs';
import { EN1 } from './life-en1.mjs';

export const LIFE = { ...AIE, ...PMS, ...EN1 };
