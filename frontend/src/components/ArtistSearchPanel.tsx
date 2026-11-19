import { appStore } from "../appStore";
import { ArtistSearchBar } from "./ArtistSearchBar";

export function ArtistSearchPanel() {
  return (
    <div className="panel p-2.5">
      <h2 className="my-5 text-2xl font-bold">Artist Collab Graph</h2>
      <ArtistSearchBar onSelect={a => appStore.seedArtist(a.id)} />
    </div>
  );
}
