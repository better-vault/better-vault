import { SceneArt } from "./scene-art";

export function FooterScene() {
  return (
    <div className="footer-scene" aria-hidden="true">
      <SceneArt name="scene-footer-sky" alt="" className="footer-landscape" />
      {(["middle", "near", "far"] as const).map((layer) => (
        <span key={layer} className={`footer-wind footer-wind-${layer}`}>
          <SceneArt name={`scene-footer-wind-${layer}`} alt="" />
          <SceneArt name={`scene-footer-wind-${layer}`} alt="" />
        </span>
      ))}
      <SceneArt name="scene-footer-hills" alt="" className="footer-landscape" />
      <SceneArt name="scene-moon" alt="" className="footer-moon" />
      <SceneArt name="scene-moon-halo" alt="" className="footer-moon footer-moon-halo" />
      {[1, 2, 3, 4].map((number) => (
        <span key={number} className={`footer-star footer-star-${number}`} />
      ))}
      <span className="footer-window" />
      {[1, 2, 3, 4].map((number) => (
        <span key={number} className={`footer-page footer-page-${number}`}>
          <SceneArt name="scene-page" alt="" />
          <SceneArt name="scene-page-turn" alt="" />
        </span>
      ))}
    </div>
  );
}
