import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { locateCitation } from "./cite-locate.mjs";

describe("locateCitation", () => {
  it("finds exact match and disambiguates using prefix/suffix", () => {
    const dom = "Premier cas : le mode WAL est rapide. Second cas : le mode WAL est rapide ici.";
    const range = locateCitation(dom, {
      quote: "le mode WAL est rapide",
      prefix: "Second cas : ",
      suffix: " ici.",
    });
    assert.ok(range);
    assert.equal(dom.slice(range[0], range[1]), "le mode WAL est rapide");
    assert.ok(range[0] > 30);
  });

  it("matches across newlines, typographic apostrophes, and extra spaces", () => {
    const dom =
      "Le mode WAL\n  laisse les lecteurs consulter le fichier principal pendant qu’une écriture s’ajoute.";
    const range = locateCitation(dom, {
      quote: "laisse les lecteurs consulter le fichier principal pendant qu'une écriture s'ajoute",
    });
    assert.ok(range);
    assert.equal(
      dom.slice(range[0], range[1]),
      "laisse les lecteurs consulter le fichier principal pendant qu’une écriture s’ajoute",
    );
  });

  it("returns null when quote is absent", () => {
    assert.equal(locateCitation("Un texte quelconque.", { quote: "absent du tout" }), null);
  });
});
