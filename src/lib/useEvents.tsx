"use client";
// Loads /events.json once per page load and shares it with every page via context.
//   const { status, events, byId } = useEvents();
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { loadEvents, type EventData } from "./events";

export type EventsState =
  | ({ status: "ready"; error: null } & EventData)
  | ({ status: "loading" | "error"; error: Error | null } & EventData);

const EMPTY: EventData = { events: [], byId: new Map(), anchorMonday: new Date(0), shiftDays: 0 };
const INITIAL: EventsState = { status: "loading", error: null, ...EMPTY };

let request: Promise<EventData> | null = null; // shared across remounts and route changes

const EventsContext = createContext<EventsState>(INITIAL);

export function EventsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<EventsState>(INITIAL);
  useEffect(() => {
    let live = true;
    request ??= loadEvents();
    request.then(
      (data) => live && setState({ status: "ready", error: null, ...data }),
      (error: Error) => {
        request = null; // allow a retry on the next mount
        if (live) setState({ status: "error", error, ...EMPTY });
      },
    );
    return () => {
      live = false;
    };
  }, []);
  return <EventsContext.Provider value={state}>{children}</EventsContext.Provider>;
}

export const useEvents = () => useContext(EventsContext);
