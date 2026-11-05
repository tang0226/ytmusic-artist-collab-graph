import { appStore } from "../../appStore";
import { ArtistSearchBar } from "../ArtistSearchBar/ArtistSearchBar";
import styles from "./ExploreToolbar.module.css";

export function ExploreToolbar() {
  return (
    <div className={styles.root}>
      <h2>Artist Collab Graph</h2>
      <ArtistSearchBar onSelect={a => appStore.seedArtist(a.id)} />
    </div>
  );
}