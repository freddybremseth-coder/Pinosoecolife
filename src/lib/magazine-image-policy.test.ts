import test from "node:test";
import assert from "node:assert/strict";
import { resolveMagazineImage } from "./magazine-image-policy";
import { magazineImageAlt } from "./magazine-image-alt";

const dedicated = "/assets/magasin/landsbyliv-monovar.webp";
const slug = "naboen-mer-enn-personen-bak-veggen";

test("dedicated local image replaces missing and generic images", () => {
  for (const candidate of [null, undefined, "", "/assets/areas.jpg", "/assets/hero-pinoso-dream.jpg", "/assets/process.jpg"]) {
    assert.equal(resolveMagazineImage(slug, candidate, dedicated), dedicated);
  }
});

test("valid new CMS image takes precedence over local fallback", () => {
  assert.equal(resolveMagazineImage(slug, "https://example.com/inland-finca.webp", dedicated), "https://example.com/inland-finca.webp");
});

test("coastal references are rejected in favor of article fallback", () => {
  assert.equal(resolveMagazineImage(slug, "https://example.com/beach-villa.jpg", dedicated), dedicated);
});

test("existing opaque coastal exception remains protected", () => {
  assert.equal(resolveMagazineImage("10000-m2-hva-gjor-du-med-plassen", "https://example.com/opaque.jpg", "/assets/areas.jpg"), "/assets/hero-pinoso-dream.jpg");
});

test("regenerative agriculture illustration remains available", () => {
  const illustration = "/assets/regenerativt-jordbruk-rotasjon.svg";
  assert.equal(resolveMagazineImage("regenerativt-jordbruk", "/assets/areas.jpg", illustration), illustration);
});

test("alt text describes known image and does not mislabel replacement images", () => {
  assert.match(magazineImageAlt(dedicated, ""), /Monóvar/);
  assert.equal(magazineImageAlt("https://example.com/new.jpg", "Ny artikkel"), "Ny artikkel");
  assert.equal(magazineImageAlt(null, ""), "");
});
