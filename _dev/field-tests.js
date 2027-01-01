// Controls for trying what can go wrong in the field. Added by serve.mjs, never by the game.
// They go through the same functions as the game, so what they set off is saved and written down as usual.
(() => {
    const weatherTo = (current, more) => {
        weather = { ...newWeather(), current, ...more };
    };
    const event = (kind, who) => () => {
        mishapScene = null;
        return startMishap(kind, Math.random, who) ? '' : 'needs older plants outdoors, and two for a theft or a raid';
    };
    // Shows a talk without saving that it was heard
    const talk = id => () => {
        const entry = STORY_TALKS.find(talk => talk.id === id);
        if (entry.cards) openScene(entry, true);
        else openStoryDialog(entry, () => {});
        return '';
    };
    const tests = {
        'Fill field': () => {
            if (growLocation !== 'outdoor') return 'move outdoors first';
            while (plants.length < trayCount()) plants.push(new Plant(STARTER_STRAINS[plants.length % 3], 'outdoor', width / 2, height / 2));
            plants.forEach((plant, i) => {
                plant.age = [1600, 2400, 3100, 3600, 2000][i];
                plant.stage = stageAt(plant.strain, plant.age);
                plant.height = 70 + i * 15;
                plant.width = plant.height * 0.4;
                plant.regrowBuds();
            });
        },
        Goat: event('animal', 'goat'),
        Deer: event('animal', 'deer'),
        Meteor: () => growLocation !== 'outdoor' ? 'move outdoors first' : landMeteor() ? '' : 'one has landed in this run already',
        Prologue: talk('prologue'),
        'Empty hooks': talk('hired'),
        'Half-price box': talk('carton'),
        Nina: talk('nina'),
        Trent: talk('trent'),
        'Qiao found': talk('rival'),
        'Qiao quality': talk('rival-quality'),
        'Qiao order': talk('rival-order'),
        'Qiao rare': talk('rival-rare'),
        'Qiao ending': talk('rival-won'),
        'Kid at gate': talk('kid'),
        'Meet Darnell': talk('meet-grade'),
        'Meet Sunny': talk('meet-strain'),
        'Meet June': talk('meet-frost'),
        'Meet Marty': talk('meet-marty'),
        'Meet Nina': talk('meet-nina'),
        'Meet Trent': talk('meet-trent'),
        'Sunny asks Earl': talk('job-sunny'),
        Invitation: talk('invite'),
        'Meteor night': talk('meteor-night'),
        'The sprout': talk('meteor-sprout'),
        'Haze tally': talk('haze-grown'),
        'Mrs. Gray': talk('gray'),
        Epilogue: talk('epilogue'),
        Theft: event('theft'),
        Raid: event('raid'),
        Ladybug: () => ladybugVisit(Math.random) ? '' : 'needs a plant outdoors, and no ladybug there yet',
        Rain: () => weatherTo('rainy', { cloudCover: 0.9, rainIntensity: 0.7 }),
        Frost: () => weatherTo('frost', { cloudCover: 0.7, frostWarning: true }),
        Clear: () => weatherTo('clear'),
        Pests: () => plants.forEach(plant => { plant.pests = min(100, plant.pests + 45); }),
        Night: () => { dayNightCycle = floor(dayNightCycle / TWO_PI) * TWO_PI + PI * 1.5; },
        Day: () => { dayNightCycle = floor(dayNightCycle / TWO_PI) * TWO_PI + PI * 0.5; },
        'End grace': () => Object.assign(player.mishaps, { safe: 0, raidSafe: 0 }),
        'End guard': () => plants.forEach(plant => { if (plant.guardUntil) plant.guardUntil = gameTime; }),
        '+1 day': () => { gameTime += DAY_TICKS; }
    };
    const panel = document.createElement('details');
    panel.style.cssText = 'position:fixed;left:4px;top:35%;z-index:99;max-width:150px;max-height:60%;overflow-y:auto;padding:4px;background:#000c;color:#fff;font:12px sans-serif;border:1px solid #f80';
    panel.innerHTML = '<summary>Field tests</summary>';
    const state = document.createElement('div');
    for (const [name, run] of Object.entries(tests)) {
        const button = document.createElement('button');
        button.textContent = name;
        button.dataset.test = name;
        button.style.cssText = 'margin:2px;padding:5px;font:12px sans-serif';
        button.onclick = () => { state.dataset.said = gameState === 'growing' ? run() || '' : 'only while growing'; };
        panel.append(button);
    }
    for (const type of ['pointerdown', 'mousedown', 'touchstart', 'touchend', 'click', 'keydown']) panel.addEventListener(type, e => e.stopPropagation());
    panel.append(state);
    document.body.append(panel);
    setInterval(() => {
        if (typeof floor === 'undefined') return; // Still loading
        const { safe, raidSafe, rolled } = player.mishaps;
        state.textContent = `Day ${today()}, ${skyPhase()}. Safe ${safe}, from raids ${raidSafe}, last roll day ${rolled}. Meteor: night ${player.meteor.rolled}, landed ${player.meteor.landed ?? 'no'}, claimed ${player.meteor.claimed ?? 'no'}. ${state.dataset.said || ''}`;
    }, 300);
})();
