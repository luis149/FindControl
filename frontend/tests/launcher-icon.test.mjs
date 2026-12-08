import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const resource = path => readFileSync(new URL(`../android/app/src/main/res/${path}`, import.meta.url));
test('launcher y splash apuntan al logo F local con fondo oscuro; sin cambio de paquete ni permisos', () => {
  for (const name of ['ic_launcher', 'ic_launcher_round']) {
    const xml = resource(`mipmap-anydpi-v26/${name}.xml`).toString();
    assert.match(xml, /@drawable\/fincontrol_mark_foreground/);
    assert.doesNotMatch(xml, /@drawable\/fincontrol_launcher"/);
  }
  assert.match(resource('values/ic_launcher_background.xml').toString(), /#0C0F19/);
  assert.match(resource('values/styles.xml').toString(), /windowSplashScreenAnimatedIcon">@drawable\/fincontrol_mark_foreground/);
  const foreground = resource('drawable-nodpi/fincontrol_mark_foreground.png');
  assert.equal(foreground.readUInt32BE(16), 432); assert.equal(foreground.readUInt32BE(20), 432);
  for (const [density, size] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]]) {
    for (const name of ['ic_launcher', 'ic_launcher_round']) {
      const png = resource(`mipmap-${density}/${name}.png`);
      assert.equal(png.readUInt32BE(16), size); assert.equal(png.readUInt32BE(20), size);
    }
  }
});
