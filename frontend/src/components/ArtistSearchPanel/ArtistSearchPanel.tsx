import { appStore } from "../../appStore";
import { ArtistSearchBar } from "../ArtistSearchBar/ArtistSearchBar";
import styles from "./ArtistSearchPanel.module.css";

export function ArtistSearchPanel() {
  return (
    <div className={`${styles.root} panel`}>
      <h2>Artist Collab Graph</h2>
      <ArtistSearchBar onSelect={a => appStore.seedArtist(a.id)} />
    </div>
  );
}