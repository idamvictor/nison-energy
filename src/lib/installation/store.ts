import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/**
 * The customer's installation postcode for this visit (sessionStorage), so it
 * carries across product pages, the basket and checkout. Only ever holds a
 * well-formed postcode (formatted, e.g. "SG1 1AB") or "".
 */
export const useInstallPostcode = create<{ postcode: string; set: (postcode: string) => void }>()(
  persist(
    (set) => ({
      postcode: "",
      set: (postcode) => set({ postcode }),
    }),
    {
      name: "ocunio-install-postcode",
      storage: createJSONStorage(() => sessionStorage),
      skipHydration: true,
      partialize: (state) => ({ postcode: state.postcode }),
    },
  ),
);
