// Reads what the try-outs found and holds it against the pass marks. Prints one line for each mark, then the count.
// A try-out that did not finish counts as failed: a check that was not run has not passed.
const fs = require('fs'); const dir = process.argv[2];
const read = n => { try { return JSON.parse(fs.readFileSync(`${dir}/${n}.json`, 'utf8')); } catch (e) { return null; } };
const marks = []; const mark = (tryout, where, what, ok) => marks.push([tryout, where, what, !!ok]);
const each = (d, fn) => { if (!d) return false; (Array.isArray(d) ? d.map(x => [x.name, x]) : Object.entries(d)).forEach(([k, v]) => fn(k, v)); return true; };
const empty = a => Array.isArray(a) && a.length === 0, all = o => Object.values(o).every(Boolean);

each(read('try_site'), (dev, o) => {
  mark('first version', dev, 'the painting comes first: nothing marked, one quiet line', o.first.veil === false && o.first.words[0]);
  mark('first version', dev, 'it opens at the right-hand end, fits the screen, and no text is too small', o.first.atRight && o.first.spill === 0 && o.first.smallText === 0);
  mark('first version', dev, 'the first screen is under 800 KB', o.weightKB < 800);
  mark('first version', dev, 'a tap on each of the eight activities opens the right one', o.tapped === '8 of 8' && empty(o.wrong));
  mark('first version', dev, 'notes come in their three kinds, and a part can be opened by its own address', o.notes.kinds.length === 3 && /--/.test(o.part.address));
  mark('first version', dev, 'Chinese works', o.zh.lang === 'zh-Hans' && o.zh.button === 'English');
  mark('first version', dev, 'the keyboard alone can do it', o.keyboard.reached && o.keyboard.k1.title && o.keyboard.k3);
  mark('first version', dev, 'the accessibility checker finds nothing, and the page raises no errors', all({ a: empty(o.problems.open), b: empty(o.problems.notes), c: empty(o.problems.parts), d: empty(o.errs) }));
}) || mark('first version', '-', 'the try-out ran', false);

each(read('try_new'), (dev, o) => {
  mark('finding the places', dev, 'starts unmarked; a tap on an empty spot says so', o.startsUnmarked && /Nothing is written/.test(o.afterMiss.join(' ')));
  mark('finding the places', dev, '"Show me where to tap" lights the places, and they can be hidden again', o.shown.water > 0 && o.shown.boat === 0 && o.hiddenAgain && o.showKept);
  mark('finding the places', dev, 'looking closer: a tap on no part says so', /Nothing is written/.test(o.missInside.join(' ')));
  mark('finding the places', dev, 'ink, colour and silk each say what they are, evenly lit', ['ink', 'colour', 'silk'].every(k => o[k].says && o[k].veil === -1) && empty(o.errs));
}) || mark('finding the places', '-', 'the try-out ran', false);

each(read('try_apart'), (dev, o) => {
  mark('pulled apart', dev, 'the sheets stand apart, all loaded, nothing spills', o.open === '1' && o.stageHidden && o.spill === 0 && o.loaded.every(Boolean));
  mark('pulled apart', dev, 'and the painting comes back', o.back.apartHidden && o.back.stageShown && empty(o.errs));
}) || mark('pulled apart', '-', 'the try-out ran', false);

each(read('try_layers'), (dev, o) => {
  mark('activities as a layer', dev, 'on the Activities layer, a tap on each of the eight opens the right one', o.tapInActivities === '8 of 8');
  mark('activities as a layer', dev, 'four sheets stand clear of one another, each with its name', o.sheets.clear && o.sheets.labelsClear && o.sheets.inside && o.sheets.spill === 0);
  mark('activities as a layer', dev, 'each of the eight pieces opens the right activity, and the way back works', o.cardsOpen === '8 of 8' && o.backToSheets);
  mark('activities as a layer', dev, 'the keyboard alone can do it', o.keyboard.every(Boolean));
  mark('activities as a layer', dev, 'Chinese works', /活动/.test(o.zh.title));
  mark('activities as a layer', dev, 'the accessibility checker finds nothing, and the page raises no errors', all({ a: empty(o.checker.cards), b: empty(o.checker.sheets), c: empty(o.checker.activities), d: empty(o.errs) }));
}) || mark('activities as a layer', '-', 'the try-out ran', false);

each(read('try_flight'), (dev, o) => {
  for (const route of ['sheets', 'layer']) {
    const r = o[route], w = `${dev}, from the ${route === 'sheets' ? 'sheets' : 'Activities layer'}`;
    if (route === 'sheets') mark('the flight', w, 'the activities face you, flat, and the other sheets are gone, before any piece moves', r.planeFlatBeforePiecesMove && r.otherSheetsGone);
    else mark('the flight', w, 'the layer starts exactly on the painting, and the rest of the painting clears away', r.layerStartsOnThePainting <= 3 && /^rgb\(/.test(r.restOfPaintingCleared));
    mark('the flight', w, 'it takes between 3 and 5 seconds', r.secondsToLand >= 3 && r.secondsToLand <= 5);
    mark('the flight', w, 'nothing jumps: no step is more than a tenth of the journey, and each piece starts where it sat', (r.planeBiggestStep || r.layerBiggestStep || 0) <= 0.1 && r.pieceBiggestStep <= 0.1 && r.piecesStartInsideLayer);
    mark('the flight', w, 'all eight move or grow, land with their names, and still open the right activity', r.travelled === '8 of 8' && r.namesShown && r.settled && !!r.opens && r.paintingInView);
    mark('the flight', w, 'a tap during the flight ends it at once', all(r.tapWhileRising) && all(r.tapWhileDrifting) && (!r.backToSheets || all(r.backToSheets)));
  }
  mark('the flight', dev, 'no movement for those who ask their device for less, and the page raises no errors', all(o.lessMovement) && empty(o.errs));
}) || mark('the flight', '-', 'the try-out ran', false);

{ const d = read('try_map');
  if (!d) mark('the map', '-', 'the try-out ran', false);
  else {
    Object.entries(d.widths).forEach(([w, r]) => {
      const at = `${w} dots wide`;
      mark('the map', at, '"Pull the activities apart" is beside the sheet\'s name, on the first screen, and no longer down in the panel', r.button.onFirstScreen && r.button.besideTheName && !r.button.inPanel && r.backOnFirstScreen);
      mark('the map', at, 'no two pieces or names touch, and nothing runs off the screen, in English and Chinese', r.touching === 0 && r.inside && r.spill === 0 && r.zh.touching === 0 && r.zh.inside && r.zh.spill === 0);
      mark('the map', at, `left stays left and above stays above, for at least 48 of the 53 clear pairs (${r.kept}, Chinese ${r.zh.kept})`, r.kept >= 48 && r.zh.kept >= 48);
      mark('the map', at, 'every piece is at least finger-sized, and all eight show without scrolling', r.smallest >= 44 && r.allInView);
      mark('the map', at, 'each piece, and each name where names are listed, opens the right activity; the way back works', r.piecesOpen === '8 of 8' && (r.namesOpen === '8 of 8' || (!r.narrow && r.namesUnder)) && r.backWorks && r.errs.length === 0);
    });
    mark('the map', `${d.sweep.widthsTried} widths and languages in between`, `nothing touches or runs off, and at least 48 of 53 keep their order (fewest ${d.sweep.fewestKept})`, d.sweep.anyTouching.length === 0 && d.sweep.allInside && d.sweep.fewestKept >= 48 && d.sweep.smallestPiece >= 44);
    mark('the map', 'phone, with movement', 'from the button to the last piece landing, nothing needs scrolling', all(d.phoneFlight));
  } }

each(read('try_long'), (dev, o) => {
  if (dev === 'askedAgain') { mark('the long scroll', 'computer, two pieces refused once', 'a piece of the painting that fails to arrive is asked for again, and arrives', o.refused === 2 && o.askedAgain >= 1 && o.holes === 0); return; }
  if (dev === 'walkWithMovement') { mark('the long scroll', 'phone, with movement', '"walk through it" from the far end of the scroll arrives at the first stop', o.arrived && !!o.title); return; }
  mark('the long scroll', dev, 'it opens at the right-hand end of the whole scroll, with nothing marked', o.opens.atRightEnd && o.opens.nothingMarked && o.opens.length > 15);
  mark('the long scroll', dev, 'you can travel the whole length: at ten places there are no gaps and the picture is sharp, and at the closest look too', o.travel.length === 10 && o.travel.every(t => t.holes === 0 && t.sharp >= 0.85) && o.reachedLeftEnd && o.closest.holes === 0 && o.closest.least >= 0.85);
  mark('the long scroll', dev, 'the strip\'s frame matches what is in view, within 1 in 100 of the length', o.travel.every(t => t.stripOff <= 0.01) && o.closest.stripOff <= 0.01);
  mark('the long scroll', dev, 'a tap or a drag on the strip takes you there, within 1 in 100; the keyboard works it too', o.stripTaps.every(d => d <= 0.01) && o.stripDrag <= 0.01 && o.stripKeys.homeIsTheRightEnd && o.stripKeys.arrowLeftTravelsLeft && o.stripKeys.endIsTheLeftEnd && o.stripKeys.saysAtTheEnds === '0 and 100');
  mark('the long scroll', dev, 'a tap on an empty spot says nothing is written there; "Show me where to tap" lights the places where you are, without moving you; "walk through it" begins at the first place, at the right-hand end', /Nothing is written/.test(o.tapElsewhere) && o.showMeWhere.stayedPut && o.showMeWhere.lit && o.showMeWhere.firstPlaceClear <= 30 && o.showMeWhere.skyStepsBack >= 150 && o.showMeWhere.farEndStepsBack >= 150 && o.walk.isTheFirstPlace && o.walk.inView);
  mark('the long scroll', dev, 'ink, colour and silk each show along the whole scroll: no gaps at ten places, and sharp for the size shown', ['ink', 'colour', 'silk'].every(l => o.layers[l].holes === 0 && o.layers[l].sharp >= 0.85 && o.layers[l].tiles && !o.layers[l].restStepsBack));
  mark('the long scroll', dev, 'the page says plainly where the ink and colour sheets are weak, and that pulling apart is the bridge\'s', /right-hand end/.test(o.layers.ink.says) && /left edge/.test(o.layers.colour.says) && /estimate/.test(o.layers.silk.says) && /bridge/i.test(o.apartTitle));
  mark('the long scroll', dev, 'coming back from pulling apart, you are at the bridge; an address that names a thing opens with it in view', o.backFromApart.bridgeInView >= 0.5 && o.backFromApart.stripShown && o.address.bridgeInView >= 0.5 && !!o.address.title);
  mark('the long scroll', dev, 'the first screen is under 800 KB, nothing spills, Chinese works, and the page raises no errors', o.firstScreenKB < 800 && o.spill === 0 && /长卷/.test(o.zh.strip) && o.errs.length === 0);
}) || mark('the long scroll', '-', 'the try-out ran', false);

each(read('try_places'), (dev, o) => {
  const n = +o.tapped.split(' of ')[1];
  mark('places along the whole scroll', dev, `a tap on each of the ${n} places opens that place`, o.tapped === `${n} of ${n}` && empty(o.wrong));
  mark('places along the whole scroll', dev, 'the lighting follows the chosen place into every stretch: it is left clear, and the rest steps back near and far', o.lighting.length === 6 && o.lighting.every(l => l.opened && l.chosen <= 30 && (l.sameStretch === null || l.sameStretch >= 150) && l.farPlace >= 150));
  mark('places along the whole scroll', dev, 'the Activities layer lights every place and nothing else', o.allLit.clear === `${n} of ${n}` && o.allLit.elsewhere.length >= 4 && o.allLit.elsewhere.every(v => v >= 150));
  mark('places along the whole scroll', dev, 'no line shows where the veils of two stretches meet, at three sizes (no column is off by more than 3 in 255)', o.joins.length === 15 && o.joins.every(j => j.worstColumn <= 3 && j.veilEffect >= 15));
  mark('places along the whole scroll', dev, 'the walk visits every place in the order the scroll is read, each in view, and comes round; after the notes, "Next" brings the painting back', o.walk.stops === n && o.walk.inOrder && o.walk.inView === `${n} of ${n}` && o.walk.comesRound && o.walk.paintingBackInView);
  mark('places along the whole scroll', dev, 'every note shows; each one that is not simply seen names its source; "Look closer" only where there is something to open; no text too small', o.notes.shown === o.notes.expected && o.notes.shown > 0 && o.notes.unsourced === 0 && o.notes.tooSmall === 0 && empty(o.notes.lookCloserWrong) && empty(o.notes.kindsWrong));
  mark('places along the whole scroll', dev, 'Chinese: every place has its name, and no source is left in English', o.zh.titles === `${n} of ${n}` && o.zh.sourcesLeftInEnglish === 0);
  mark('places along the whole scroll', dev, 'an address that names a place far along the scroll opens with it lit and in view', o.address.right && o.address.inView && o.address.lit);
  mark('places along the whole scroll', dev, 'the accessibility checker finds nothing, nothing spills, and the page raises no errors', Object.values(o.checker).length === 3 && Object.values(o.checker).every(empty) && o.spill === 0 && empty(o.errs));
}) || mark('places along the whole scroll', '-', 'the try-out ran', false);

{ const d = read('try_moving'), BEFORE = { phone: 594, computer: 388 };     // the first screen's weight on the copy here, before any movement was added
  const T = 'parts set moving';
  if (!d) mark(T, '-', 'the try-out ran', false);
  else {
    Object.entries(d).forEach(([dev, o]) => {
      if (dev === 'lessMovement') { Object.entries(o).forEach(([tag, r]) => mark(T, `${tag}, on a device that asks for less movement`, 'never moves, fetches nothing, says why, and still shows what is said about it', r.noButton && r.saysWhy && r.noOverlay && r.nothingFetched && r.notesStillShown >= 4)); return; }
      mark(T, dev, `the first screen fetches nothing of any movement, and is no more than 100 KB heavier than before movement was added (${o.first.weightKB} KB now, ${BEFORE[dev]} before, on the copy here)`, o.first.movingFetched === 0 && o.first.weightKB <= BEFORE[dev] + 100 && o.spill === 0 && empty(o.errs));
      Object.entries(o.places).forEach(([tag, q]) => {
        const w = `${dev}, ${tag}`, near = (a, b, by) => Math.abs(a - b) <= by;
        mark(T, w, 'with the movement off the page is the painting: nothing of the movement is fetched or shown until it is asked for', q.fetchedOnChoosing === 0 && q.sizes.every(r => r.offNoOverlay) && q.button === 'Set it moving');
        mark(T, w, 'it starts and ends on the painted pose: every piece under a tenth of a degree at both ends, and at rest sitting within one screen dot of the painting, at two sizes', q.sizes.length === 2 && q.sizes.every(r => r.start.length === q.pieces.length && r.start.every(v => Math.abs(v) < 0.1) && r.end.every(v => Math.abs(v) < 0.1) && Math.abs(r.rest.shift[0]) <= 1 && Math.abs(r.rest.shift[1]) <= 1));
        mark(T, w, 'each piece moves as the lists say (it sways both ways by its amount, or draws back one way and strikes home), and the picture really changes', q.sizes.every(r => q.pieces.every((pc, k) => pc.stroke === 'sway' ? pc.swing <= 10 && near(r.most[k], pc.swing, 0.1) && near(r.least[k], -pc.swing, 0.1) : pc.swing <= 15 && near(r.most[k], pc.swing, 0.1) && near(r.least[k], 0, 0.1)) && r.changed >= 30));
        mark(T, w, 'when it ends by itself the painting is there again, at the size and the place it had, dot for dot, and the button is as it was', q.sizes.every(r => r.endsByItself && r.backWhereItWas && r.after.largestAnywhere === 0 && r.buttonBack === 'Set it moving / false'));
        mark(T, w, 'one tap stops it and does nothing else; the keyboard starts and stops it and keeps its place; leaving the place takes it away', q.tap.stopped && q.tap.buttonAtOnce === 'Set it moving' && q.tap.samePlace && q.tap.sizeBack && q.keyboard.focusKept && q.keyboard.stopped && q.keyboard.focusAfter === 'move' && q.leaving.gone && q.leaving.movedOn);
        mark(T, w, 'each thing said about the movement names its source or carries its mark, and it says plainly that what shows behind is not painting; Chinese too; no text too small', /^How it moves/.test(q.said.heading) && q.said.notes >= 4 && q.said.unsourcedAndUnmarked === 0 && q.said.sources >= 1 && q.said.saysEstimate && q.said.small === 0 && q.zh.heading === '它怎样动' && q.zh.notes === q.said.notes && q.zh.unsourcedAndUnmarked === 0 && q.zh.saysEstimate && q.zh.button === '让它动起来' && q.zh.small === 0);
        mark(T, w, 'the accessibility checker finds nothing, in English and in Chinese', empty(q.checker.english) && empty(q.checker.chinese));
        // added on 18 December, before it was built: a movement too small to see brings the painting closer
        mark(T, w, `where a piece would travel under 1.8 screen dots the painting comes closer by itself, by a glide and not a jump, until the movement can be seen with every moving part in view; where it can be seen already the size is left alone (${q.sizes.map(r => r.would >= 1.8 ? `${r.would}: left alone` : `${r.would}: came ${r.came} times closer, to ${r.seen}, in ${r.glide.ms} ms`).join('; ')})`,
          q.sizes.every(r => r.would >= 1.8 ? r.came === 1 : r.came > 1.05 && r.seen >= 1.8 && r.inView && r.glide.frames >= 15 && r.glide.ms >= 400 && r.glide.ms <= 1200 && r.glide.largest <= 1.12));
        if (q.hand) mark(T, w, 'where the painting came closer by itself, a visitor who moves or sizes it meanwhile is not taken back, and another button puts it back at once', q.hand.movedStays && q.hand.sizedStays && q.hand.otherButtonPutsBackAtOnce);
      });
    });
  } }

{ const d = read('try_unroll'), T = 'the whole scroll, unrolling';
  if (!d) mark(T, '-', 'the try-out ran', false);
  else Object.entries(d).forEach(([dev, o]) => {
    if (dev === 'lessMovement') { mark(T, 'a device that asks for less movement', 'is not offered it, and the painting stays where it is', o.noLink && o.stays); return; }
    mark(T, dev, `it travels left at a steady pace: within a tenth of 30 screen dots a second (${o.pace.dotsASecond}), with no jump of more than 3 (${o.pace.largestStep})`, o.link === 'Let it unroll' && Math.abs(o.pace.dotsASecond - 30) <= 3 && o.pace.largestStep <= 3 && o.pace.frames > 100);
    mark(T, dev, 'nothing is laid on the painting while it travels, one quiet line says what is happening, and stopped it is the painting again, dot for dot', !o.travelling.veil && !o.travelling.pieces && /Unrolling/.test(o.travelling.says.join(' ')) && /stop/i.test(o.travelling.says.join(' ')) && o.stoppedIsThePainting.same && o.stoppedIsThePainting.sheetSlid === 'none');
    mark(T, dev, 'a tap stops it where it is and chooses nothing; a key stops it; the strip stops it and takes you where you point' + (o.wheel ? '; so does the wheel' : ''), all(o.tap) && all(o.key) && all(o.strip) && (!o.wheel || o.wheel.stopped));
    mark(T, dev, `each part that can move stirs once as it reaches the middle of the view, and the travel waits for it and then goes on from where it rested; a part too small to see there brings the painting closer first, and it goes back after (${o.stirs.map(r => r.would >= 1.8 ? 'as it is' : 'came ' + r.came + ' times closer').join(', ')})`,
      o.stirs.length >= 4 && o.stirs.every(r => r.began && r.waits && r.restsNearTheMiddle && r.ended && r.goesOn && r.once && r.sizeBack && (r.would >= 1.8 ? r.came === 1 : r.came > 1.05 && r.seen >= 1.8 && r.inView)));
    mark(T, dev, 'at a part brought closer, a tap stops the unrolling and so does a key; the painting goes back to the size and the place where the travel rested, and nothing is chosen', o.closerStops.length >= 2 && o.closerStops.every(all));
    mark(T, dev, 'no gaps: every piece of the painting has arrived before it comes into view', o.travelling.holes === 0 && o.holesOnTheWay === 0);
    mark(T, dev, 'at the left-hand end it stops, says so and offers the way back; asked there, it does not set off', o.end.atTheEnd && o.end.stopped && o.end.says && o.end.offersBack && o.end.backAtTheStart && !o.end.askedAtTheEnd.travels && o.end.askedAtTheEnd.says);
    mark(T, dev, 'the keyboard alone starts and stops it and keeps its place; Chinese works; the accessibility checker finds nothing; nothing spills; no errors', all(o.keyboard) && o.zh.link === '让长卷自己展开' && /长卷/.test(o.zh.says) && empty(o.checker) && o.spill === 0 && empty(o.errs));
  }); }

let last = ''; marks.forEach(([t, w, what, ok]) => { if (t !== last) { console.log('\n' + t.toUpperCase()); last = t; } console.log(`  ${ok ? 'pass' : 'FAIL'}  ${w}: ${what}`); });
const failed = marks.filter(m => !m[3]).length;
console.log(`\n${marks.length - failed} of ${marks.length} marks pass.` + (failed ? ` ${failed} FAIL.` : ''));
process.exit(failed ? 1 : 0);
