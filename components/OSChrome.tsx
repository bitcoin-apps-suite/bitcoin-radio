"use client";

import { useFrame } from "@/lib/framed";
import Dock from "./Dock";
import OSTaskbar from "./OSTaskbar";
import TopMenuBar from "./TopMenuBar";

/**
 * The Bitcoin OS frame every bApp shares: menu bar, taskbar, dock. Hidden when bRadio is framed by
 * bWalletX (or running in its in-app browser), because the wallet draws its own bars around the page.
 */
export default function OSChrome() {
  const frame = useFrame();
  if (frame.compact) return null;
  return (
    <>
      <TopMenuBar />
      <OSTaskbar currentPage="listen" />
      <Dock />
    </>
  );
}
