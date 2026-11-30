"use client";

import { useState, type CSSProperties, type MouseEvent } from "react";
import { SceneArt } from "./scene-art";

interface Flight {
  id: number;
  left: number;
  top: number;
  dx: number;
  dy: number;
}

export function HeroFlight() {
  const [flight, setFlight] = useState<Flight>();

  function sendPage(event: MouseEvent<HTMLButtonElement>) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const area = event.currentTarget.getBoundingClientRect();
    const scale = Math.max(area.width / 480, area.height / 280);
    const position = area.width <= 640 ? .8 : area.width <= 1100 ? .88 : .6;
    const vaultX = 360 * scale + (area.width - 480 * scale) * position;
    const vaultY = 237 * scale + (area.height - 280 * scale);
    const left = event.detail === 0 ? area.width * .28 : event.clientX - area.left;
    const top = event.detail === 0 ? area.height * .68 : event.clientY - area.top;

    setFlight({ id: event.timeStamp, left, top, dx: vaultX - left, dy: vaultY - top });
  }

  return (
    <>
      <button
        type="button"
        className="hero-flight-trigger"
        onClick={sendPage}
        aria-label="Send a page flying to the vault"
      />
      {flight && (
        <span
          key={flight.id}
          className="hero-flight"
          style={{
            left: flight.left,
            top: flight.top,
            "--flight-x": `${flight.dx}px`,
            "--flight-y": `${flight.dy}px`,
          } as CSSProperties}
          aria-hidden="true"
          onAnimationEnd={(event) => { if (event.target === event.currentTarget) setFlight(undefined); }}
        >
          <span className="hero-flight-paper">
            <SceneArt name="scene-page" alt="" />
            <SceneArt name="scene-page-turn" alt="" />
          </span>
          <span>reading</span>
          <span>linking</span>
          <span>remembered</span>
        </span>
      )}
    </>
  );
}
