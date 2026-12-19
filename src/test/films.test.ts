import { describe, expect, it } from "vitest";
import { formatDuration, resolveStream, splitGenres, toFilm } from "@/lib/films";

describe("formatDuration", () => {
  it("affiche les minutes sous la forme « 1 h 49 »", () => {
    expect(formatDuration(109)).toBe("1 h 49");
    expect(formatDuration(120)).toBe("2 h 00");
    expect(formatDuration(45)).toBe("45 min");
    expect(formatDuration(null)).toBeNull();
  });
});

describe("splitGenres", () => {
  it("découpe la chaîne séparée par des virgules", () => {
    expect(splitGenres("Action, Aventure ,Action,")).toEqual(["Action", "Aventure"]);
    expect(splitGenres(null)).toEqual([]);
  });
});

describe("toFilm", () => {
  it("mappe les colonnes de movies vers les champs du brief", () => {
    expect(
      toFilm({
        id: "a", title: " Titre ", poster_url: "https://x/p.jpg", release_year: 2024,
        category_id: "c", description: "Syn", duration_minutes: 109, categories: { name: "Action" },
      }),
    ).toEqual({
      id: "a", title: "Titre", poster: "https://x/p.jpg", year: 2024,
      genres: "Action", synopsis: "Syn", duration: 109, categoryId: "c",
    });
  });
});

describe("resolveStream", () => {
  it("ne donne aucun flux pour une vidéo du site sans session", () => {
    expect(resolveStream("id1", "chunked://videos/chunked/x/manifest.json", null)).toBeNull();
  });
  it("passe par le lecteur protégé avec la session du membre", () => {
    expect(resolveStream("id1", "chunked://videos/chunked/x/manifest.json", "tok en")).toEqual({
      src: "/api/public/video/id1?t=tok%20en", isHls: false, downloadUrl: null,
    });
  });
  it("lit un flux HLS directement", () => {
    expect(resolveStream("id1", "https://cdn.example.com/a/index.m3u8?x=1", "t")).toEqual({
      src: "https://cdn.example.com/a/index.m3u8?x=1", isHls: true, downloadUrl: "https://cdn.example.com/a/index.m3u8?x=1",
    });
    expect(resolveStream("id1", "https://cdn.example.com/a.mp4", "t")?.isHls).toBe(false);
  });
});
