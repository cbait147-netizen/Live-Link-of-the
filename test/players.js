/* The player rules, tested without a database: the handle filter is the game's
   own rename filter, and the public player never carries the sign-in identity. */
const assert = require("assert");
const path = require("path");

let pass = 0, fail = 0;
async function ok(name, fn) {
  try {
    await fn();
    pass++;
    console.log("PASS " + name);
  } catch (err) {
    fail++;
    console.log("FAIL " + name + " \u2014 " + (err && err.message));
  }
}

(async () => {
  const core = await import(path.join(__dirname, "..", "player-core.mjs"));

  await ok("cleanHandle(\"Vex Marlow\") is ok and the handle is Vex Marlow", () => {
    assert.deepStrictEqual(core.cleanHandle("Vex Marlow"), { ok: true, handle: "Vex Marlow" });
  });

  await ok("cleanHandle(\"  Vex Marlow  \") trims the spaces", () => {
    assert.deepStrictEqual(core.cleanHandle("  Vex Marlow  "), { ok: true, handle: "Vex Marlow" });
  });

  await ok("cleanHandle(\"Vex!@#$%\") strips the symbols", () => {
    assert.deepStrictEqual(core.cleanHandle("Vex!@#$%"), { ok: true, handle: "Vex" });
  });

  await ok("cleanHandle(\"ab\") is refused with the game's sentence", () => {
    assert.deepStrictEqual(core.cleanHandle("ab"), {
      ok: false, error: "Pick a name with at least three characters."
    });
  });

  await ok("cleanHandle(\"\") and cleanHandle(null) are refused with the same sentence", () => {
    for (const raw of ["", null]) {
      assert.deepStrictEqual(core.cleanHandle(raw), {
        ok: false, error: "Pick a name with at least three characters."
      });
    }
  });

  await ok("cleanHandle cuts a long name to 18 characters", () => {
    assert.deepStrictEqual(core.cleanHandle("abcdefghijklmnopqrstuvwxyz"), {
      ok: true, handle: "abcdefghijklmnopqr"
    });
  });

  await ok("cleanHandle keeps the apostrophe, hyphen and dot", () => {
    assert.deepStrictEqual(core.cleanHandle("O'Brien-Smith Jr."), {
      ok: true, handle: "O'Brien-Smith Jr."
    });
  });

  await ok("publicPlayer drops sub and turns banned into a boolean", () => {
    const got = core.publicPlayer({
      id: 7, sub: "s3cret", handle: "Vex", created_at: 1, donator_until: 0, banned: 1
    });
    assert.deepStrictEqual(got, { id: 7, handle: "Vex", created_at: 1, donator_until: 0, banned: true });
    assert.strictEqual("sub" in got, false);
  });

  console.log("\n" + pass + "/" + (pass + fail) + " player checks passed");
  if (fail) process.exit(1);
})();
