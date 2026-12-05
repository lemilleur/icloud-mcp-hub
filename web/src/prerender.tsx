import { renderToString } from "react-dom/server";
import { App } from "./App";
import { pageMetadata, publicPaths, publicOriginPlaceholder } from "./seo";

export { pageMetadata, publicPaths, publicOriginPlaceholder };
export function render(path: string) {
  return renderToString(
    <App initialPath={path} initialOrigin={publicOriginPlaceholder} />,
  );
}
