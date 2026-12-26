// Shared resistor / potentiometer symbol style (View > Symbol Style). The signal lives with the other view
// preferences in state/ui so the menu, the canvas and the library tiles all read the same source of truth.
import { symbolStyle, type SymbolStyle } from '../../state/ui';

export { symbolStyle };
export type { SymbolStyle };

/** True for the IEC rectangle body, false for the US zigzag track. Reading `.value` lets a rendering
 *  component / effect subscribe to a later style change. */
export const iecStyle = (): boolean => symbolStyle.value === 'IEC';
