import { createContext } from 'react';

/** True inside the inspect close-up, where shapes must not play sound or light the room. */
export const InspectContext = createContext(false);
