import { LIGHT, REST, NECK, lightDirection } from './engine/look';
import { clickRings, scanBand } from './engine/effects';
import { spring, unit } from './engine/motion';
import { arrival, models } from '../content';
import { selectedModel, modelEvent, reportPrint } from './model';
import type { Character } from './character';
import { letterPlayback } from './letter';
import { makePrint } from './print';
import { ghostPass } from './engine/ghost';
import { residentMesh, still } from './sources';
import registration from '../../public/media/bust.json?raw';
import type { BustInfo } from './deform';
import { camera, project } from './engine/camera';
import { box, characterRect, dockedLayout, heroLayout, imageRect, roomDock, type RoomPose } from './engine/layout';
import { measurePins } from './anchors';
import { progress, beat } from './scenes';
import { nextFrame, cancelFrame } from './clock';
import { motionQuery } from './query';
import { passTimeline } from './pass';

// A client-side return, context restore, or motion preference change keeps the
// visit in the same document. A browser reload starts a new intro.
let openingPrinted = false;

export function mountStage(root: HTMLElement, resuming = false, openingPointer?: PointerEvent) {
  const query = new URLSearchParams(location.search);
  const isolateWake = query.has('debug') && query.get('isolate') === 'wake';
  const fixedPose = isolateWake || (query.has('debug') && ['ring','scan','intro'].includes(query.get('isolate') ?? ''));
  const rings = clickRings(), scanner = scanBand();
  let lastScan = 0, introStart: number | undefined;
  const replay = root.querySelector<HTMLButtonElement>('[data-replay]')!;
  const pass = passTimeline(replay,query,resuming);
  let lastOpeningPaint = 0, openingFrames = 0, slowOpening = false;
  let frozenOpening = query.has('debug') && !!query.get('pass') && Number.isFinite(Number(query.get('pass')));
  if (fixedPose || root.dataset.resuming) pass.cancel();
  const canvas = root.querySelector<HTMLCanvasElement>('.print-stage')!;
  const sections = Array.from(
    root.querySelectorAll<HTMLElement>('[data-scene]')
  );
  const opening = root.querySelector<HTMLElement>('.opening')!;
  const openingPin = opening.querySelector<HTMLElement>('.opening-pin')!;
  const heroDock = opening.querySelector<HTMLElement>('[data-dock=arrive]')!;
  const header = document.querySelector<HTMLElement>('.topbar')!;
  const runway = root.querySelector<HTMLElement>('.work-runway')!;
  const docks = Object.fromEntries(Array.from(root.querySelectorAll<HTMLElement>('[data-dock]'),
    element => [element.dataset.dock, element])) as Record<RoomPose['name'], HTMLElement>;
  const syncPins = measurePins(root);
  const leaders = opening.querySelector<SVGSVGElement>('.pin-leaders')!;
  let labelsOnly = false;
  const readout = root.querySelector<HTMLElement>('[data-heading]')!;
  const needle = root.querySelector<HTMLElement>('.heading-needle')!;
  const nodIndicator = root.querySelector<HTMLElement>('.nod-indicator')!;
  const motion = matchMedia(motionQuery);
  const events = new AbortController();
  const opts = { signal: events.signal };
  let print: ReturnType<typeof makePrint>,
    generation = 0,
    frame = 0;
  let mesh: BustInfo | undefined;
  let scanReady = false;
  let scanUnavailable = false;
  let scanRequest:Promise<void> | undefined;
  let lensRequested = false;
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const sealLight = lightDirection(LIGHT.azimuth,LIGHT.elevation);
  let lensX = spring(22), lensY = spring(22), lensOpen = 0;
  let pointerOverPage = false;
  const ring = root.querySelector<HTMLElement>('.lens-ring')!;
  const ghost = heroDock.querySelector<HTMLElement>('.arrival-ghost')!;
  const input = ghost.querySelector('img')!;
  const mount = heroDock.querySelector<HTMLElement>('#portrait-mount')!;
  const poster = mount.querySelector('img')!;
  let block = 0;
  function clearOpening() {
    ghost.style.removeProperty('opacity');
    mount.style.removeProperty('background');
    mount.style.removeProperty('opacity');
    poster.style.removeProperty('opacity');
    canvas.style.removeProperty('image-rendering');
    canvas.style.removeProperty('mask');
  }
  let backdrop: ReturnType<typeof ghostPass> | undefined;
  let last = 0,
    lastMove = openingPointer?.timeStamp ?? -Infinity;
  let wasHolding = false;
  let breathStart: number | undefined;
  let followYaw = spring(4.6), restYaw = spring(4.6,REST.yaw);
  let followPitch = spring(4.6), restPitch = spring(4.6,REST.pitch), followRoll = spring(4.6,REST.roll);
  const followRole = spring(4.6);
  let lampX = spring(6), lampY = spring(6);
  const pointer = [openingPointer?.clientX ?? -1000, openingPointer?.clientY ?? -1000];
  const ledger = root.querySelector<HTMLElement>('#experience')!;
  let previousRole = -1;
  let failedFrame = false;
  let lastDock: {name:RoomPose['name']; scale:number; angle:number} | undefined;
  let measureLayout: ReturnType<typeof heroLayout> | undefined;
  let layout: ReturnType<NonNullable<typeof measureLayout>> | undefined;
  let layoutWidth = 0, layoutHeight = 0;
  function invalidate() { layout = undefined; schedule(); }
  const letter = root.querySelector<HTMLElement>('#contact')!;
  const ending = letterPlayback(letter);
  let part = 0,
    partVelocity = 0;

  let character:Character | undefined;
  let waitingForCharacter = false;
  let characterFailed = false;
  let characterStart = 0;
  let modelMix:number | undefined;
  function prepareCharacter() {
    if ((selectedModel()!=='character' && !lensRequested) || character || characterFailed || waitingForCharacter || !motion.matches) return;
    waitingForCharacter = true;
    void import('./character').then(module => module.loadCharacter()).then(asset => {
      if (events.signal.aborted) return;
      character = asset;
      schedule();
    }).catch(() => {
      if (!events.signal.aborted) {
        characterFailed=true;
        if (selectedModel()==='character') stop();
      }
    }).finally(() => { waitingForCharacter=false; });
  }

  // Tab can land before the scroll into Measure has painted its first frame.
  function revealFocusedProof() {
    const label = opening.querySelector('#proof a:focus-visible')?.parentElement;
    if (!label) return;
    if (scanReady) modelMix = 0;
    else {
      label.style.setProperty('--pin-opacity','1');
      label.style.pointerEvents = 'auto';
    }
  }

  function prepareScan() {
    if (scanReady || scanRequest || scanUnavailable) return scanRequest;
    const token = generation;
    scanRequest = residentMesh((bytes,total)=>{
      if (token!==generation || root.dataset.stage==='on') return;
      root.dataset.meshProgress=String(bytes/total);
      readout.textContent=arrival.loading(Math.round(100*bytes/total));
    }).then(data=>{
      if (generation!==token || !print) return;
      print.useMesh(data); scanReady=true; mesh=data.info;
      revealFocusedProof();
      measureLayout=heroLayout(root,mesh,data);
      layout=undefined;
      if (root.dataset.stage==='on') schedule();
    }).catch(()=>{
      if (generation===token) {
        scanUnavailable=true;
        if (selectedModel()==='specimen') stop();
      }
    }).finally(()=>{ if (generation===token) scanRequest=undefined; });
    return scanRequest;
  }

  function draw(time: number) {
    frame = 0;
    if (!print || !mesh || !measureLayout || document.hidden || !root.getClientRects().length) {
      ending.pause();
      return;
    }
    if (!print.poll()) { schedule(); return; }
    if (selectedModel()==='character' && !character && root.dataset.source!=='mesh') return;
    if (pass.waiting && pass.eligible() && !prepareOpening()) { schedule(); return; }
    const openingFrame = pass.tick();
    // Replay adds a scan on the live print. Its first reveal must reach
    // the screen even when there is only time for one frame of the band.
    const replayBust = openingFrame?.manual && openingFrame.output && !openingFrame.flight;
    const startReplayScan = replayBust && !scanner.frame(time,0,1).active;
    if (openingFrame) {
      const t = openingFrame.time;
      if (openingFrame.skipped && !openingFrame.done) {
        // The rush can be quick even when a single full-size dissolve
        // takes longer than the whole Skip. Screen out the existing ink
        // with hard-edged cells, then submit the rest print just once.
        const radius = 2*Math.SQRT2*openingFrame.fade;
        canvas.style.mask = 'radial-gradient(circle, black '+radius+'px, transparent 0) 0 0 / 4px 4px';
        mount.style.opacity = '0';
        schedule();
        return;
      }
      // Measure cadence before switching off the opening grid. Even the
      // first full-size dissolve can block the next frame on a slow GPU.
      if (openingFrame.flight) slowOpening = ++openingFrames * 25 < t * 1000;
      const now = performance.now();
      const interval = now-lastOpeningPaint;
      const lateBust = openingFrame.output && !openingFrame.flight && !frozenOpening && !startReplayScan &&
        interval > 1000/30 && 2*interval > (2.60-t)*1000;
      if (lateBust) {
        schedule();
        return;
      }
      lastOpeningPaint = now;
      if (openingFrame.done) clearOpening();
      else {
        mount.style.opacity = String(Math.max(0,1-t/.30));
        if (openingFrame.model==='specimen') poster.style.opacity = '1';
        else mount.style.background = 'url("/media/character/poster-540.webp") center / 100% 100% no-repeat';
        ghost.style.opacity = String(1-beat(t,.22,.30)+beat(t,1.85,2.25));
        canvas.style.imageRendering = 'pixelated';
      }
      characterStart = lastScan = time;
      if (openingFrame.done) { last = time; scanner.reset(); }
    }
    if (root.dataset.source !== 'mesh') {
      characterStart = time;
      if (fixedPose) {
        restYaw = spring(4.6); restPitch = spring(4.6); followRoll = spring(4.6);
      }
      if (!openingFrame && !openingPrinted && (!fixedPose || query.get('isolate')==='intro')) introStart = time;
      openingPrinted = true;
      root.dataset.source = 'mesh';
      root.dataset.stage = 'on';
      delete root.dataset.resuming;
    }
    // The shelf stamp is display:none until the shelf observes data-stage=on.
    // Its canvas is a viewport-sized surface, even while the dock has no CSS box.
    const width = document.documentElement.clientWidth, height = document.documentElement.clientHeight;
    if (!width || !height) { schedule(); return; }
    if (!layout || width !== layoutWidth || height !== layoutHeight) {
      layout = measureLayout(width,height);
      // Frame the backdrop from the upright print, independent of the head's turn.
      const {eyeY,headPx,cx} = layout.hero;
      const crown = eyeY - mesh.crown * headPx;
      const dock = box(heroDock), pin = box(openingPin);
      block = Math.ceil(Math.max(dock.h,height-crown)/21);
      ghost.style.setProperty('--live-block', block+'px');
      ghost.style.setProperty('--live-foot', (dock.y+dock.h-pin.y-height)+'px');
      ghost.style.setProperty('--live-center', (pin.x+cx-dock.x)+'px');
      layoutWidth = width; layoutHeight = height;
    }
    const elapsed = Math.max(0, (time - last) / 1000);
    const dt = Math.min(0.05, elapsed);
    last = time;
    const p = progress(opening.getBoundingClientRect());
    const intro = introStart === undefined ? 1 : Math.min(1, Math.max(0,(time-introStart)/1100));
    if (introStart!==undefined && intro>=1) {
      introStart = undefined;
      if (p<.08) { scanner.start(time,1200,'intro'); lastScan=time; }
    }
    const hold = pass.active || pass.frozenRest || (p<.08 && (intro<1 || scanner.introducing(time)));
    if (wasHolding && !hold && Number.isFinite(lastMove)) lastMove = time;
    wasHolding = hold;
    const idle = !fixedPose && (hold || time-lastMove>=3400);
    const {cx,eyeY} = layout.hero;
    const u = fixedPose ? 0 : unit((pointer[0]-cx)/(width/2));
    const v = fixedPose ? 0 : unit((pointer[1]-eyeY)/(pointer[1]<eyeY ? eyeY : height-eyeY));
    const light = lightDirection(LIGHT.azimuth + lampX(idle ? 0 : .45*u, elapsed),
      LIGHT.elevation + lampY(idle ? 0 : -.25*v, elapsed));
    if (idle && !hold) breathStart ??= Number.isFinite(lastMove) ? lastMove+3400 : time;
    else breathStart = undefined;
    const phase = breathStart === undefined ? 0 : (time-breathStart)*2*Math.PI/22000;
    const restingYaw = idle ? REST.yaw + .05*Math.sin(phase) : 0;
    const restingPitch = REST.pitch + .012*Math.sin(phase);
    const pointerYaw = followYaw(idle ? 0 : 1.25*Math.sign(u)*Math.abs(u)**1.3, elapsed);
    const statueYaw = restYaw(restingYaw, elapsed);
    const pointerPitch = followPitch(idle ? 0 : .16*v, elapsed);
    const lift = restPitch(idle ? restingPitch : 0, elapsed);
    const roll = followRoll(idle ? REST.roll : 0, elapsed);
    const bounds = sections.map((s) => s.getBoundingClientRect());
    const letterBeat = beat(
      innerHeight * 0.9 - bounds[5].top,
      0,
      innerHeight * 0.85
    );
    // Integrate the 60/18/0.6 wordmark spring in bounded substeps.
    for (let remaining = dt; remaining > 0; ) {
      const step = Math.min(remaining, 1 / 120);
      partVelocity +=
        ((60 * (letterBeat - part) - 18 * partVelocity) / 0.6) * step;
      part += partVelocity * step;
      remaining -= step;
    }
    letter.style.setProperty('--part', String(part));
    const inMeasure = p>=.16 && bounds[2].top>0;
    if (inMeasure && scanUnavailable) { stop(); return; }
    if (inMeasure && !scanReady) void prepareScan();
    const target = character && (!scanReady || (selectedModel()==='character' && !inMeasure)) ? 1 : 0;
    modelMix ??= target;
    modelMix += Math.sign(target-modelMix)*Math.min(Math.abs(target-modelMix),elapsed/.45);
    const showCharacter = modelMix>=.5;
    const mix = openingFrame?.output ? openingFrame.share : modelMix;
    const modelDissolve = 1-Math.abs(2*mix-1);
    const seam = beat(p, 0.7, 1);
    const docked = bounds[2].top <= 0;
    const dissolve = docked
      ? 1 - beat(-bounds[2].top, 0, innerHeight * 0.06)
      : seam;
    // Within the sticky opening the canvas belongs between the name and the SVG annotations.
    if (!docked && canvas.parentElement !== openingPin) openingPin.append(canvas);
    root.dataset.docked = String(docked);
    opening.style.setProperty('--sheet-shade', String(0.35 * seam));
    const exit = beat(p, 0.08, 0.28);
    // Arrive settles front-on. A small pointer-driven turn remains on Measure.
    const influence = idle ? 0 : beat(p, .28, .5);
    const arrive = (1-exit)*(1-seam);
    const pointerTurn = pointerYaw*(arrive + influence*.3/1.25*(1-seam));
    const turn = statueYaw*arrive + pointerTurn;
    // Pointer Y grows down the screen. In mesh space positive pitch lifts the nose.
    const pointerNod = pointerPitch*(arrive + influence*.06/.16*(1-seam));
    const nod = lift*arrive - pointerNod;
    root.style.setProperty('--intro-opacity', String(1 - exit));
    root.style.setProperty('--intro-hit', exit < 0.9 ? 'auto' : 'none');
    root.style.setProperty('--name-travel', exit * innerWidth * 0.15 + 'px');
    const readoutOpacity = beat(p, 0.43, 0.6) * (1 - beat(p, 0.65, 0.7));
    root.style.setProperty('--readout-opacity',String(readoutOpacity));
    const inLedger =
      bounds[3].top < innerHeight * 0.65 && bounds[4].top > innerHeight * 0.45;
    const index = Number(ledger.dataset.roleIndex);
    if (inLedger && index !== previousRole) {
      if (previousRole !== -1) { scanner.start(time,450,'role'); lastScan=time; }
      previousRole = index;
    } else if (!inLedger) previousRole = -1;
    const roleTarget = inLedger ? (index - 3) * Math.PI / 36 : 0;
    const roleYaw = followRole(roleTarget, elapsed);
    let pose = {...layout.hero};
    let roomDissolve = 0;
    let seal = 0;
    if (docked) {
      const mark = docks.aside ? box(docks.aside) : undefined;
      const room = roomDock(bounds, runway.getBoundingClientRect().bottom, docks.study.getBoundingClientRect().top, mark,
        header.getBoundingClientRect().bottom, docks.letter.offsetHeight, height);
      const container = docks[room.name];
      const rect = room.name === 'aside' && mark ? mark : box(container);
      if (!rect.w || !rect.h) {
        canvas.style.opacity = '0';
        schedule();
        return;
      }
      // The browser scrolls the last submitted pixels with their physical dock
      // even between animation frames. Keep the renderer's viewport coordinate system.
      if (canvas.parentElement !== container) container.append(canvas);
      canvas.style.setProperty('--dock-left', -(rect.x + container.clientLeft) + 'px');
      canvas.style.setProperty('--dock-top', -(rect.y + container.clientTop) + 'px');
      canvas.style.setProperty('--dock-viewport', document.documentElement.clientWidth + 'px');
      const local = dockedLayout(mesh, rect, room, elapsed, lastDock?.name === room.name ? lastDock : undefined);
      pose = local.pose;
      lastDock = {name:room.name, scale:local.scale, angle:local.angle};
      roomDissolve = 1 - room.ink;
      seal = Number(room.name === 'study');
    } else lastDock = undefined;
    if (canvas.style.opacity) canvas.style.removeProperty('opacity');
    print.setSource(ending.source(!showCharacter && lastDock?.name === 'letter' && letterBeat > .65));
    // The poster was printed with a camera framed by its own native box.
    // Begin the reveal there and ease to the full-height stage camera.
    let cameraHeight = height;
    if (!docked && p<.08 && intro<1) {
      const posterBox=heroDock.getBoundingClientRect();
      const startScale=posterBox.height/mesh.framing.height;
      const startEye=posterBox.y+posterBox.height/2+mesh.framing.centerY*startScale;
      // Settle the crop before the last cells fill at the viewport edge.
      const t=beat(intro,0,.55);
      pose.headPx=startScale+(pose.headPx-startScale)*t;
      pose.eyeY=startEye+(pose.eyeY-startEye)*t;
      cameraHeight=posterBox.height+(height-posterBox.height)*t;
    }
    pose.headPx *= 1-.06*dissolve;
    const cell = print.cellCss * (1 + 3*dissolve);
    const angle = seal ? 0 : Math.max(mesh.yaw[0], Math.min(mesh.yaw[1], turn + roleYaw));
    // Keep the existing milliradian turn steps for the dial, mesh and pins.
    const renderedYaw = Math.round(angle * 1000) / 1000;
    const view = camera(width,height,pose,cameraHeight);
    const renderedPitch = Math.round(nod*1000)/1000;
    const renderedRoll = Math.round(roll*arrive*1000)/1000;
    const chestYaw = seal ? 0 : NECK.chest*(pointerTurn+roleYaw);
    // A cold scan can take longer than the whole scroll through Measure.
    // Keep the gutter links on their usual scroll curve through the dissolve.
    // Only their SVG lines and rings need the finished bust.
    const preview = inMeasure && modelMix!==0 && (!scanReady || labelsOnly);
    if (labelsOnly!==preview) {
      labelsOnly = preview;
      leaders.style.visibility = labelsOnly ? 'hidden' : '';
    }
    syncPins(modelMix===0 || labelsOnly ? p : 0,renderedYaw,renderedPitch,renderedRoll,chestYaw,mesh,view);
    if (inMeasure && !scanReady) revealFocusedProof();
    const keep = [];
    if (!docked && (exit<1 || readoutOpacity>0)) {
      const region = box(openingPin);
      const copy = readoutOpacity>0 ? layout.proofCopy : layout.arrivalCopy;
      keep.push(...copy.map(r => ({...r,x:r.x+region.x,y:r.y+region.y})));
    }
    if (docked && bounds[5].top<height) {
      keep.push(...layout.contactCopy.map(r => ({...r,x:r.x+bounds[5].left,y:r.y+bounds[5].top})));
    }
    if ((idle || (fixedPose && query.get('isolate')==='scan')) && dissolve===0 && Math.max(lastMove,lastScan)+14000<=time) {
      scanner.start(time,1200,'idle');
      lastScan = time;
    }
    // A requested Replay keeps the dial's scan sweep, compressed into the
    // incoming half of the switch. The automatic opening has no scan band.
    if (startReplayScan)
      scanner.start(time-(openingFrame.time-2.425)*1000,175,'replay');
    const band = scanner.frame(time,project([0,mesh.crown,0],view).y,project([0,mesh.bottom,0],view).y);
    // Education is an impression on a seal. Its ink stays fixed after the
    // scroll handoff, even as the Character's idle clock continues elsewhere.
    const tile = showCharacter && character ? {asset:character,index:seal || pass.frozenRest ? 0 : character.frameAt(time-characterStart,renderedYaw,mesh.yaw)} : undefined;
    const cartoon = openingFrame?.output && openingFrame.flight && openingFrame.model==='specimen';
    // Only the automatic opening can keep the incoming mesh on the 4 px
    // grid until rest when frames exceed 25 ms. Replay scans at full size.
    const gridBust = openingFrame?.output && !openingFrame.flight && !replayBust && slowOpening && !frozenOpening;
    const activeModel = tile || cartoon ? 'character' : 'specimen';
    if (root.dataset.print!==activeModel) root.dataset.print=activeModel;
    const rect = tile && docked ? characterRect(pose,mesh,tile.asset.info.headBox) : imageRect(pose,mesh);
    const cellCss = cartoon || gridBust ? 4 : tile ? (pose.clip && pose.clip.w < 160 ? 2 : tile.asset.info.cell) : cell;
    let lens;
    if (!openingFrame && lensRequested && character && scanReady && !docked && p<.16 && fine.matches) {
      const head = character.info.headBox;
      const characterBox = tile ? rect : characterRect(pose,mesh,head);
      const scaleX = characterBox.w/head.referenceWidth, scaleY = characterBox.h/(head.referenceWidth*700/540);
      const left=characterBox.x+head.x*scaleX, top=characterBox.y+head.y*scaleY;
      const w=head.width*scaleX, h=head.height*scaleY;
      const inside = pointerOverPage && pointer[0]>=left && pointer[0]<=left+w && pointer[1]>=top && pointer[1]<=top+h;
      if (!lensOpen && inside) { lensX=spring(22,pointer[0]); lensY=spring(22,pointer[1]); }
      lensOpen = Math.max(0,Math.min(1,lensOpen+(inside ? 1 : -1)*elapsed/.25));
      if (lensOpen>0) {
        const x=lensX(pointer[0],elapsed), y=lensY(pointer[1],elapsed);
        const radius=.13*heroDock.offsetWidth*lensOpen*(1-beat(p,.08,.16));
        const altScale=h/(mesh.crown-mesh.chin);
        const meshView = tile ? camera(width,height,{...pose,cx:left+w/2,eyeY:top+mesh.crown*altScale,headPx:altScale}) : view;
        lens={x,y,radius,meshView,rect:characterBox,tile:{asset:character,index:character.frameAt(time-characterStart,renderedYaw,mesh.yaw)}};
        ring.style.cssText='width:'+2*radius+'px;height:'+2*radius+'px;transform:translate('+ (x-radius)+'px,'+(y-radius)+'px)';
      }
    } else lensOpen=0;
    ring.hidden=!lens;
    if (!docked && exit<1 && bounds[0].bottom>0 && bounds[0].top<height) {
      backdrop ??= ghostPass(ghost);
      backdrop.draw(time);
    }
    const flight = openingFrame && (openingFrame.flight || gridBust)
      ? {time:openingFrame.time,block,eye:eyeY,head:pose.headPx,keep:layout.passCopy} : undefined;
    const reveal = replayBust ? 1-modelDissolve : docked || p>=.08 ? 1 : intro;
    print.render({character:tile,cartoon,lens,pass:flight,intro:reveal,band,pose,view,rect,keep,
      yaw:renderedYaw,pitch:renderedPitch,roll:renderedRoll,chestYaw,light:seal ? sealLight : light,
      rings:rings.frame(time),dissolve:Math.max(dissolve,roomDissolve,modelDissolve),cellCss,seal},time);
    reportPrint(openingFrame && !openingFrame.skipped ? openingFrame.share : print.characterShare());
    const degrees = Math.round(renderedYaw * 180 / Math.PI);
    needle.style.transform = 'rotate(' + degrees + 'deg)';
    nodIndicator.style.transform = 'translateY('+(-Math.sign(nod)*Math.round(Math.abs(nod)*8/.16))+'px)';
    const heading = openingFrame?.heading ?? (tile ? (tile.asset.yaw ? models.follow : models.idle) : arrival.heading(degrees, idle));
    if (readout.textContent !== heading) readout.textContent = heading;
    frame = nextFrame(renderFrame);
  }
  function prepareOpening() {
    if (!print) return false;
    try {
      const renderer = print.preparePass();
      const specimen = selectedModel()==='specimen';
      if (!input.complete || (specimen && !poster.complete) || !renderer.poll()) return false;
      if (input.naturalWidth!==16 || input.naturalHeight!==21 || (specimen && !poster.naturalWidth)) {
        pass.cancel();
        return true;
      }
      const source = pass.poster();
      if (!source) return false;
      renderer.start(input,source);
      print.resetTrail();
      modelMix = Number(!specimen);
      resetOpening();
      if (pass.eligible()) pass.begin();
    } catch {
      // A failed optional program or texture must not take down the live print.
      pass.cancel();
    }
    return true;
  }
  function renderFrame(time: number) {
    try {
      draw(time);
      failedFrame = false;
    } catch {
      // Retry a transient draw on the next real frame. Repeated render failures
      // use the posters. Context loss and load errors have their own fallbacks.
      if (failedFrame) stop();
      else { failedFrame = true; schedule(); }
    }
  }
  function schedule() {
    if (print && mesh && !frame && !document.hidden) frame = nextFrame(renderFrame);
  }
  function leaveOpening() {
    if (pass.active) {
      reportPrint(Number(selectedModel()==='character'));
      readout.textContent=selectedModel()==='character' ? models.idle : arrival.heading(Math.round(REST.yaw*180/Math.PI),true);
    }
    pass.cancel();
    clearOpening();
  }
  function stop() {
    leaveOpening();
    generation++;
    failedFrame = false;
    canvas.style.removeProperty('opacity');
    scanReady=false; scanRequest=undefined; lensOpen=0; ring.hidden=true;
    introStart = undefined;
    wasHolding = false;
    breathStart = undefined;
    rings.reset(); scanner.reset(); lastScan = performance.now();
    mesh = undefined;
    measureLayout = undefined; layout = undefined; lastDock = undefined;
    if (canvas.parentElement && canvas.parentElement !== root) root.insertBefore(canvas,opening);
    ending.source(false);
    cancelFrame(frame);
    frame = 0;
    delete root.dataset.resuming;
    root.dataset.stage = 'still';
    root.dataset.source = 'still';
    delete root.dataset.meshProgress;
    delete root.dataset.print;
    modelMix=undefined;
    labelsOnly=false;
    leaders.style.removeProperty('visibility');
    root
      .querySelectorAll<HTMLElement>('.proof-pins li')
      .forEach((li) => li.style.removeProperty('pointer-events'));
    backdrop?.dispose();
    backdrop = undefined;
    print?.dispose();
    print = undefined;
  }
  function useStillLayout() {
    resuming = false;
    stop();
    canvas.remove();
  }
  async function configure() {
    if (!motion.matches) return useStillLayout();
    if (typeof WebGL2RenderingContext === 'undefined') return useStillLayout();
    if (print) return;
    if (!resuming) {
      root.dataset.stage = 'loading';
      lastScan = performance.now();
    }
    resuming = false;
    if (!canvas.isConnected) root.insertBefore(canvas,opening);
    const token = ++generation;
    try {
      prepareCharacter();
      // Both models use the same registration and camera. Character can begin
      // with its own poster while the packed scan stays entirely on demand.
      const characterFirst = selectedModel()==='character';
      const source = characterFirst ? document.createElement('canvas') : await still.load();
      if (generation !== token) return;
      print = makePrint(canvas, source);
      if (!print) { stop(); return; }
      if (pass.waiting && pass.eligible()) {
        try { print.preparePass(); } catch { pass.cancel(); }
      }
      const loading = (fraction: number) => {
        root.dataset.meshProgress = String(fraction);
        readout.textContent = selectedModel()==='character' ? models.idle : arrival.loading(Math.round(100*Number(root.dataset.meshProgress)));
      };
      loading(0);
      if (characterFirst) {
        mesh=JSON.parse(registration) as BustInfo;
        measureLayout=heroLayout(root,mesh);
        if (lensRequested) void prepareScan();
      } else {
        await prepareScan();
        if (generation!==token || !scanReady) return;
      }
      // Leave the selected poster up for a paint before the first sweep.
      if (pass.waiting) schedule();
      else renderFrame(performance.now());
    } catch {
      if (generation === token) stop();
    }
  }
  window.addEventListener(modelEvent, () => {
    pass.skip();
    if (scanUnavailable && selectedModel()==='specimen') { scanUnavailable=false; void configure(); }
    if (characterFailed) { characterFailed=false; void configure(); }
    prepareCharacter();
    if (selectedModel()==='specimen' && print) void prepareScan();
    schedule();
  },opts);
  function enterDock() {
    if (!fine.matches || !motion.matches || fixedPose || progress(opening.getBoundingClientRect())>=.16) return;
    lensRequested=true; prepareCharacter();
    if (print && selectedModel()==='character') void prepareScan();
  }
  heroDock.addEventListener('pointerenter',enterDock,opts);
  document.documentElement.addEventListener('pointerleave',()=>{pointerOverPage=false;},opts);
  function resetOpening() {
    openingFrames = lastOpeningPaint = 0;
    slowOpening = false;
    followYaw = spring(4.6); restYaw = spring(4.6,fixedPose ? 0 : REST.yaw);
    followPitch = spring(4.6); restPitch = spring(4.6,fixedPose ? 0 : REST.pitch);
    followRoll = spring(4.6,fixedPose ? 0 : REST.roll);
    lampX = spring(6); lampY = spring(6);
    introStart = undefined;
    scanner.reset(); rings.reset();
    lastScan = performance.now();
  }
  replay.addEventListener('click',() => {
    if (root.dataset.stage !== 'on') return;
    // The isolated reveal is still available for inspecting the scan band.
    if (fixedPose) { resetOpening(); introStart = performance.now(); }
    else {
      if (!pass.active) frozenOpening = false;
      pass.replay();
    }
  },opts);
  window.addEventListener('keydown',e => { if (e.key==='Escape') pass.skip(); },opts);
  window.addEventListener('wheel',pass.skip,{...opts,passive:true});
  window.addEventListener('scroll',pass.skip,opts);
  const skipControl = (e: Event) => {
    if (e.target instanceof Element && e.target.closest('.model-switch,.model-output button')) pass.skip();
  };
  window.addEventListener('click',skipControl,{...opts,capture:true});
  window.addEventListener('pointerdown',skipControl,opts);
  opening.addEventListener('pointerdown', e => {
    if (!(e.target instanceof Element)) return;
    const control = e.target.closest('a,button,input,select,textarea,label,summary,[contenteditable],[role=button],[role=link],[tabindex]');
    if (pass.active && (!control || !opening.contains(control))) { pass.skip(); return; }
    if (isolateWake || root.dataset.stage !== 'on' || !e.isPrimary || e.button !== 0 ||
        (e.pointerType !== 'mouse' && e.pointerType !== 'pen') || (control && opening.contains(control))) return;
    rings.start(e.clientX,e.clientY,canvas.clientWidth,canvas.clientHeight,performance.now());
  },opts);
  opening.addEventListener(
    'focusin',
    (e) => {
      if (!print || !(e.target instanceof HTMLElement)) return;
      const rect = opening.getBoundingClientRect();
      const p = progress(rect);
      const proof = !!e.target.closest('#proof');
      if (proof) revealFocusedProof();
      if ((proof && (p < 0.6 || p > 0.65)) || (!proof && p > 0.08))
        window.scrollTo(
          0,
          scrollY + rect.top + (proof ? 0.61 : 0) * (rect.height - innerHeight)
        );
    },
    opts
  );
  window.addEventListener(
    'pointermove',
    (e) => {
      pointerOverPage=e.pointerType!=='touch';
      pointer[0] = e.clientX;
      pointer[1] = e.clientY;
      lastMove = performance.now();
      if (!pass.active && e.pointerType !== 'touch' && (!fixedPose || isolateWake)) {
        const samples = e.getCoalescedEvents?.();
        for (const sample of samples?.length ? samples : [e])
          print?.move(sample.clientX,sample.clientY,sample.timeStamp);
      }
    },
    opts
  );
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      stop();
    },
    opts
  );
  canvas.addEventListener('webglcontextrestored', configure, opts);
  motion.addEventListener('change', configure, opts);
  window.addEventListener('pagehide',leaveOpening,opts);
  window.addEventListener('hashchange',pass.skip,opts);
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) { leaveOpening(); ending.pause(); }
      else schedule();
    },
    opts
  );
  window.addEventListener('resize', invalidate, opts);
  document.fonts.addEventListener('loadingdone', invalidate, opts);
  const resize = new ResizeObserver(invalidate);
  resize.observe(root);
  const debugWindow = window as Window & { __stage?: { pass(): unknown; seekPass(t:number): void; maps():unknown; probe(): unknown; placement(): unknown; difference(): unknown } };
  if (query.has('debug'))
    debugWindow.__stage = { pass:pass.snapshot, seekPass(t) { frozenOpening=true; pass.seek(t); },
      maps:()=>print?.preparePass().read(), placement: () => print?.placement(), difference: () => print?.difference(), probe: () => ({...(print?.probe() ?? {ready:false}),
      ringSerial:rings.serial, silhouetteHalf:layout?.half, nameGap:layout?.gap}) };
  void configure();
  return () => {
    delete debugWindow.__stage;
    events.abort();
    resize.disconnect();
    stop();
    if (!canvas.parentElement) root.insertBefore(canvas,opening);
  };
}
