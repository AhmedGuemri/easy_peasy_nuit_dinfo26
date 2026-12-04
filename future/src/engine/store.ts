import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { getRoom, startRoomId } from '../content';
import { clearNarration, pauseNarration, resumeNarration, setNarrationVolume } from './narration';
import { placeAtSpawn, player, type Pose } from './player';
import { releaseLock, requestLock } from './pointerLock';
import type { ControlMode, PanelDef, Phase } from './types';

export interface MoveTarget {
  x: number;
  z: number;
  /** Stop when this close to the target (used when walking up to an object). */
  stopAt: number;
}

export interface GameState {
  /* Saved to localStorage */
  mode: ControlMode;
  volume: number;
  hasSave: boolean;
  roomId: string;
  flags: Record<string, boolean>;
  inventory: string[];
  firedTriggers: string[];
  pose: Pose | null;

  /* Session only */
  phase: Phase;
  /** Incremented each time a game starts or resumes from the menu. */
  epoch: number;
  locked: boolean;
  /** Area of the room the player is standing in. */
  areaId: string | null;
  subtitle: string | null;
  panel: PanelDef | null;
  inspecting: string | null;
  hovered: string | null;
  menu: { objectId: string; x: number; y: number } | null;
  moveTarget: MoveTarget | null;
  toast: string | null;

  start: (fresh: boolean) => void;
  pause: () => void;
  resume: () => void;
  end: () => void;
  toMenu: () => void;
  setMode: (mode: ControlMode) => void;
  setVolume: (volume: number) => void;
  openPanel: (panel: PanelDef) => void;
  closePanel: () => void;
  openInspect: (objectId: string) => void;
  closeInspect: () => void;
  /** Move to another room, at one of its entries. The queued narration keeps playing. */
  goToRoom: (roomId: string, entry?: string) => void;
}

const overlaysClosed = { panel: null, inspecting: null, menu: null, moveTarget: null, hovered: null, toast: null };

export const useGame = create<GameState>()(
  persist(
    (set, get) => {
      /** Keyboard mode owns the pointer only while the player is actually walking around. */
      const syncLock = () => {
        const s = get();
        if (s.phase === 'playing' && s.mode === 'keyboard' && !s.panel && !s.inspecting) requestLock();
        else releaseLock();
      };

      return {
        mode: 'keyboard',
        volume: 1,
        hasSave: false,
        roomId: startRoomId,
        flags: {},
        inventory: [],
        firedTriggers: [],
        pose: null,

        phase: 'menu',
        epoch: 0,
        locked: false,
        areaId: null,
        subtitle: null,
        ...overlaysClosed,

        start: (fresh) => {
          clearNarration();
          const saved = get().pose;
          if (fresh || !get().hasSave || !saved) {
            placeAtSpawn(startRoomId);
            set({ roomId: startRoomId, flags: {}, inventory: [], firedTriggers: [], pose: null });
          } else {
            Object.assign(player, saved);
          }
          set({ ...overlaysClosed, areaId: null, phase: 'playing', hasSave: true, epoch: get().epoch + 1 });
          syncLock();
        },

        pause: () => {
          if (get().phase !== 'playing') return;
          pauseNarration();
          set({ phase: 'paused', menu: null, hovered: null });
          syncLock();
        },

        resume: () => {
          if (get().phase !== 'paused') return;
          set({ phase: 'playing' });
          resumeNarration();
          syncLock();
        },

        end: () => {
          set({ ...overlaysClosed, phase: 'ended', hasSave: false, pose: null });
          syncLock();
        },

        toMenu: () => {
          clearNarration();
          set({ ...overlaysClosed, phase: 'menu' });
          syncLock();
        },

        setMode: (mode) => {
          set({ mode, moveTarget: null, menu: null, hovered: null });
          syncLock();
        },

        setVolume: (volume) => {
          set({ volume });
          setNarrationVolume(volume);
        },

        openPanel: (panel) => {
          set({ panel, menu: null, moveTarget: null });
          syncLock();
        },
        closePanel: () => {
          set({ panel: null });
          syncLock();
        },
        openInspect: (objectId) => {
          set({ inspecting: objectId, menu: null, moveTarget: null });
          syncLock();
        },
        closeInspect: () => {
          set({ inspecting: null });
          syncLock();
        },
        goToRoom: (roomId, entry) => {
          const room = getRoom(roomId);
          placeAtSpawn(room.id, entry);
          // Save the new position at once, so a reload never puts the old pose in the new room.
          set({ roomId: room.id, areaId: null, menu: null, moveTarget: null, hovered: null, pose: { ...player } });
        },
      };
    },
    {
      name: 'nuit-dinfo26-save',
      // Bump when the world changes so much that old saves no longer make sense.
      // v2: the single room became the museum hall.
      version: 2,
      migrate: () => ({}) as GameState,
      partialize: (s) => ({
        mode: s.mode,
        volume: s.volume,
        hasSave: s.hasSave,
        roomId: s.roomId,
        flags: s.flags,
        inventory: s.inventory,
        firedTriggers: s.firedTriggers,
        pose: s.pose,
      }),
    },
  ),
);
