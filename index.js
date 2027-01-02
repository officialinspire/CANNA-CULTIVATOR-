// === GAME STATE ===
let gameState = 'openingCredits'; // openingCredits, titleScreen, modeSelect, strainSelect, locationSelect, growing, shop, hybridization, paused, settings, strainList, seedSelect, achievements, saveData, photo, story, trim
const newPlayer = () => ({
    money: 500,
    inventory: {
        seeds: [
            // Seeds have: {strain, gender, quality}
            { strain: 'Northern Lights', gender: null, quality: 1.0 },
            { strain: 'Sour Diesel', gender: null, quality: 1.0 },
            { strain: 'Purple Haze', gender: null, quality: 1.0 }
        ],
        nutrients: { nitrogen: 10, phosphorus: 10, potassium: 10 },
        pesticide: 5,
        water: 100,
        lights: { type: 'basic', power: 100 },
        frostCover: false,
        extraTray: false,
        reservoir: false,
        tank: 0, // Water in the reservoir, apart from the stock above
        dripFeed: false
    },
    harvestedWeed: [], // Batches: {id, strain, amount, quality, price, location, held}. An id is never used twice in a run. held: see RESERVED STOCK
    nextBatch: 1,
    market: [], // Harvest Market orders that are open now. See refreshMarket()
    journal: { pin: null, indoor: null, log: [] }, // See FIELD JOURNAL
    mishaps: newMishaps(), // See FARM MISHAPS
    ladybug: newLadybug(), // See LADYBUG GUARD
    meteor: newMeteor(), // See METEOR
    story: newStory(), // See STORY
    plugs: newPlugs(), // See THE PLUGS
    completedFirstHarvest: false,
    unlockedStrains: ['Northern Lights', 'Sour Diesel', 'Purple Haze'] // Track unlocked strains
});

// === THE PLUGS ===
// Six regulars, all adults of 21 or more. Each has market orders of a kind of their own and one
// signature assignment, a job, which is taken on this screen, runs until a day in the game and is
// delivered to through the Market by the same sale as everything else. All of it is in player.plugs:
// { buyers: { id: { met, favor, loyal, done, missed, job } }, gray: the same, recent, invite }. met, loyal, done, missed
// and invite are the day it happened, or null. Ids of buyers and jobs are saved, so never rename them.
//
// Favor: FAVOR.order for a buyer's whole market order, FAVOR.job for their job, and FAVOR.miss less for
// a job that runs out. A market order that closes costs nothing. Loyal, for good: FAVOR.loyal, and the
// job done. A job that ran out can be taken again the next day.
const FAVOR = { order: 1, job: 2, miss: 1, loyal: 3 };

// days: how long a job stays open. then: what it asks for once the first part is in.
// Mrs. Gray comes once all six are loyal, and is not one of them: she has no favor, and counts for no
// loyalty. Her job is delivered to like the others. Once it is done she has again, over and over.
const GRAY = { id: 'gray', hi: 'I buy quietly, and I don’t haggle.',
    job: { id: 'gray-final', name: 'Hold the Market', kind: 'grade', quality: 90, size: 150, premium: 10, days: 30 },
    again: { id: 'gray-standing', name: 'The Quiet Order', kind: 'grade', quality: 85, size: 100, premium: 6, days: 20 } };
const PLUGS = [ // In the order their market orders come round
    { id: 'darnell', likes: 'Top grade. Starts low.', hi: 'My people ask questions. Especially the ones who still owe me money.',
        loyal: 'Full price. Don’t tell anybody I said that. I’ve got a reputation to keep low.',
        job: { id: 'darnell-sample', name: 'Just a Sample', kind: 'grade', quality: 85, size: 10, premium: -5, days: 20, then: { size: 80, premium: 4 } } },
    { id: 'sunny', likes: 'Variety.', hi: 'I’ve driven forty minutes for weirder things.',
        loyal: 'You’re my people now. I’d have a ceremony, but last time a goat ate the wreath.',
        job: { id: 'sunny-variety', name: 'A Plate with Some Colors', kind: 'variety', size: 60, premium: 3, days: 20 } },
    { id: 'june', likes: 'Bulk, and FROST+.', hi: 'I buy for the whole Thursday card table, honey.',
        loyal: 'I told the whole table this is the only farm we buy from. Walt put it to a vote. I didn’t count his.',
        job: { id: 'june-circle', name: 'The Thursday Circle', kind: 'bulk', quality: 60, size: 300, premium: 3, days: 30 } },
    { id: 'marty', likes: 'Affordable stock.', hi: 'My customers count change. I need stock they can afford.',
        loyal: 'I threw the white boxes out. Your jars are in the front window, where Nina can see them from her chandelier.',
        job: { id: 'marty-shelf', name: 'The Bottom Shelf', kind: 'value', cap: 25, size: 120, premium: 2, days: 15 } },
    { id: 'nina', likes: 'Indoor, verified.', hi: 'My lab tests everything. Indoor, with a number on it.',
        loyal: 'You’re on the permanent shelf. Printed label and everything. Marty’s still on masking tape.',
        job: { id: 'nina-shortage', name: 'Short Supply', kind: 'indoor', quality: 90, size: 80, premium: 6, days: 20 } },
    { id: 'trent', likes: 'One steady batch, on time.', hi: 'Campus demand is up and to the right.',
        loyal: 'I’m moving you from vendor to strategic partner. It’s not a raise. It’s more of a feeling. Strong year, though.',
        job: { id: 'trent-batch', name: 'Q4 Deliverables', kind: 'batch', quality: 80, size: 100, premium: 4, days: 10 } }
];

// What has to be remembered about farm mishaps. Days here are days spent outdoors with something growing.
const MISHAP_GRACE = 20; // The first crop is ripe by then
const MISHAP_REST = 10; // After any of them
const RAID_GRACE = 40, RAID_REST = 60;
function newMishaps() {
    return {
        safe: MISHAP_GRACE, // Days until one can happen
        raidSafe: RAID_GRACE, // And until a raid can
        rolled: 0, // The last calendar day that had its chance, so no day has two
        news: null // A raid the player has not been told about yet: its journal event
    };
}

// And about ladybugs, in the same kind of days. See LADYBUG GUARD.
const LADYBUG = { chance: 0.06, days: 3, rest: 10, grace: 4 }; // rest: between visits. grace: before the first.
function newLadybug() {
    return {
        rest: LADYBUG.grace, // Days until one can come
        rolled: 0 // The last calendar day that had its chance
    };
}

// And about the meteor, which comes down once in a run at most. Nights are counted by the sky, from 0.
const METEOR = { chance: 1 / 250, strain: 'Meteor Haze' }; // chance: for each night watched in the field
function newMeteor() {
    return {
        rolled: -1, // The last night that had its chance
        landed: null, // The day it came down
        claimed: null // The day the player brought home what it left
    };
}
let player = newPlayer();

let plants = [];
const BASE_TRAYS = 4;
// How many plants fit: worked out from the upgrade in the player's save, and stored nowhere else
const trayCount = (inventory = player.inventory) => BASE_TRAYS + (inventory.extraTray === true ? 1 : 0);
let gameTime = 0;
let dayNightCycle = 0;
let timeSpeed = 0.25; // Slowed down even more for relaxed gameplay (was 0.3)
let gamePaused = false;
let previousGameState = null;
let savedGameplayState = null; // Stores the actual gameplay state when entering pause/settings

// === AUDIO SYSTEM ===
const AUDIO_DEFAULTS = {
    musicVolume: 0.5,
    sfxVolume: 0.7,
    ambienceVolume: 0.5,
    musicEnabled: true,
    sfxEnabled: true,
    hapticsEnabled: true
};
let audioSettings = { ...AUDIO_DEFAULTS };
let audioLoaded = false;

let fadeAlpha = 255; // For the light reveal of the title screen

// === WEATHER SYSTEM ===
const newWeather = () => ({
    current: 'clear', // clear, cloudy, rainy, frost
    temperature: 70,
    humidity: 50,
    cloudCover: 0,
    rainIntensity: 0,
    frostWarning: false
});
let weather = newWeather();

// === STRAIN DATABASE ===
// 37 strains and a secret one. parents and needs are the recipe: hints, the Genetics Lab and the cross itself all read
// them through RECIPE_NEEDS. Several strains may share a pair of parents.
const strainDatabase = {
    // === STARTER STRAINS (Always unlocked) ===
    'Northern Lights': {
        color: [120, 255, 120],
        growthRate: 1.0,
        potency: 70,
        price: 15,
        flowering: 60,
        difficulty: 'easy',
        rarity: 'common',
        parents: null,
        unlocked: true,
        leafShape: 'wide',
        budDensity: 'medium',
        needs: {}
    },
    'Sour Diesel': {
        color: [255, 255, 100],
        growthRate: 0.9,
        potency: 85,
        price: 20,
        flowering: 70,
        difficulty: 'medium',
        rarity: 'common',
        parents: null,
        unlocked: true,
        leafShape: 'narrow',
        budDensity: 'loose',
        needs: {}
    },
    'Purple Haze': {
        color: [200, 120, 255],
        growthRate: 0.8,
        potency: 90,
        price: 25,
        flowering: 75,
        difficulty: 'hard',
        rarity: 'common',
        parents: null,
        unlocked: true,
        leafShape: 'medium',
        budDensity: 'dense',
        needs: {}
    },

    // === TIER 1: Basic Crosses (Unlocked by breeding starters) ===
    'White Widow': {
        color: [200, 255, 200],
        growthRate: 0.95,
        potency: 80,
        price: 30,
        flowering: 65,
        difficulty: 'medium',
        rarity: 'uncommon',
        parents: ['Northern Lights', 'Sour Diesel'],
        unlocked: false,
        leafShape: 'wide',
        budDensity: 'dense',
        needs: {}
    },
    'Blue Dream': {
        color: [150, 180, 255],
        growthRate: 0.85,
        potency: 85,
        price: 35,
        flowering: 68,
        difficulty: 'medium',
        rarity: 'uncommon',
        parents: ['Purple Haze', 'Northern Lights'],
        unlocked: false,
        leafShape: 'medium',
        budDensity: 'medium',
        needs: {}
    },
    'Green Crack': {
        color: [100, 255, 100],
        growthRate: 1.1,
        potency: 78,
        price: 28,
        flowering: 55,
        difficulty: 'easy',
        rarity: 'uncommon',
        parents: ['Sour Diesel', 'Northern Lights'],
        unlocked: false,
        leafShape: 'narrow',
        budDensity: 'loose',
        needs: {}
    },
    'Granddaddy Purple': {
        color: [180, 100, 220],
        growthRate: 0.75,
        potency: 92,
        price: 40,
        flowering: 70,
        difficulty: 'medium',
        rarity: 'uncommon',
        parents: ['Purple Haze', 'Purple Haze'],
        unlocked: false,
        leafShape: 'wide',
        budDensity: 'dense',
        needs: {}
    },

    // === TIER 2: Advanced Crosses ===
    'OG Kush': {
        color: [140, 220, 140],
        growthRate: 0.88,
        potency: 88,
        price: 45,
        flowering: 65,
        difficulty: 'hard',
        rarity: 'rare',
        parents: ['White Widow', 'Green Crack'],
        unlocked: false,
        leafShape: 'medium',
        budDensity: 'dense',
        needs: { place: 'indoor' }
    },
    'Girl Scout Cookies': {
        color: [190, 160, 220],
        growthRate: 0.82,
        potency: 94,
        price: 50,
        flowering: 72,
        difficulty: 'hard',
        rarity: 'rare',
        parents: ['OG Kush', 'Granddaddy Purple'],
        unlocked: false,
        leafShape: 'medium',
        budDensity: 'dense',
        needs: {}
    },
    'Jack Herer': {
        color: [160, 240, 130],
        growthRate: 0.9,
        potency: 86,
        price: 42,
        flowering: 68,
        difficulty: 'medium',
        rarity: 'rare',
        parents: ['Northern Lights', 'Green Crack'],
        unlocked: false,
        leafShape: 'narrow',
        budDensity: 'medium',
        needs: {}
    },
    'AK-47': {
        color: [200, 240, 180],
        growthRate: 0.92,
        potency: 90,
        price: 48,
        flowering: 66,
        difficulty: 'medium',
        rarity: 'rare',
        parents: ['Sour Diesel', 'White Widow'],
        unlocked: false,
        leafShape: 'medium',
        budDensity: 'medium',
        needs: {}
    },

    // === TIER 3: Expert Level ===
    'Gorilla Glue #4': {
        color: [130, 200, 120],
        growthRate: 0.78,
        potency: 96,
        price: 60,
        flowering: 75,
        difficulty: 'hard',
        rarity: 'epic',
        parents: ['Girl Scout Cookies', 'OG Kush'],
        unlocked: false,
        leafShape: 'wide',
        budDensity: 'very dense',
        needs: {}
    },
    'Gelato': {
        color: [220, 180, 255],
        growthRate: 0.8,
        potency: 95,
        price: 58,
        flowering: 70,
        difficulty: 'hard',
        rarity: 'epic',
        parents: ['Girl Scout Cookies', 'Blue Dream'],
        unlocked: false,
        leafShape: 'medium',
        budDensity: 'dense',
        needs: {}
    },
    'Zkittlez': {
        color: [255, 150, 200],
        growthRate: 0.83,
        potency: 93,
        price: 55,
        flowering: 68,
        difficulty: 'hard',
        rarity: 'epic',
        parents: ['Granddaddy Purple', 'Blue Dream'],
        unlocked: false,
        leafShape: 'wide',
        budDensity: 'dense',
        needs: {}
    },
    'Wedding Cake': {
        color: [240, 220, 255],
        growthRate: 0.85,
        potency: 92,
        price: 56,
        flowering: 69,
        difficulty: 'hard',
        rarity: 'epic',
        parents: ['Girl Scout Cookies', 'White Widow'],
        unlocked: false,
        leafShape: 'medium',
        budDensity: 'very dense',
        needs: { place: 'indoor' }
    },

    // === SPECIAL STRAINS (Unique requirements) ===
    'Alaskan Ice': {
        color: [180, 230, 255],
        growthRate: 0.7,
        potency: 88,
        price: 65,
        flowering: 80,
        difficulty: 'expert',
        rarity: 'epic',
        parents: ['White Widow', 'Blue Dream'],
        unlocked: false,
        leafShape: 'narrow',
        budDensity: 'medium',
        needs: { frost: true }
    },
    'Durban Poison': {
        color: [120, 255, 150],
        growthRate: 1.05,
        potency: 84,
        price: 38,
        flowering: 62,
        difficulty: 'medium',
        rarity: 'rare',
        parents: ['Sour Diesel', 'Green Crack'],
        unlocked: false,
        leafShape: 'narrow',
        budDensity: 'loose',
        needs: { place: 'outdoor' }
    },
    'Chemdog': {
        color: [170, 220, 150],
        growthRate: 0.87,
        potency: 91,
        price: 52,
        flowering: 71,
        difficulty: 'hard',
        rarity: 'rare',
        parents: ['OG Kush', 'Sour Diesel'],
        unlocked: false,
        leafShape: 'medium',
        budDensity: 'dense',
        needs: {}
    },
    'Strawberry Cough': {
        color: [255, 180, 180],
        growthRate: 0.9,
        potency: 82,
        price: 44,
        flowering: 64,
        difficulty: 'medium',
        rarity: 'rare',
        parents: ['Green Crack', 'Blue Dream'],
        unlocked: false,
        leafShape: 'medium',
        budDensity: 'medium',
        needs: {}
    },

    // === TIER 4: Master Crosses ===
    'Runtz': {
        color: [255, 200, 255],
        growthRate: 0.81,
        potency: 97,
        price: 70,
        flowering: 73,
        difficulty: 'expert',
        rarity: 'legendary',
        parents: ['Zkittlez', 'Gelato'],
        unlocked: false,
        leafShape: 'medium',
        budDensity: 'very dense',
        needs: { place: 'indoor' }
    },
    'Sunset Sherbet': {
        color: [255, 170, 150],
        growthRate: 0.79,
        potency: 94,
        price: 62,
        flowering: 71,
        difficulty: 'hard',
        rarity: 'epic',
        parents: ['Girl Scout Cookies', 'Zkittlez'],
        unlocked: false,
        leafShape: 'wide',
        budDensity: 'dense',
        needs: {}
    },
    'Pineapple Express': {
        color: [255, 240, 100],
        growthRate: 0.93,
        potency: 87,
        price: 46,
        flowering: 66,
        difficulty: 'medium',
        rarity: 'rare',
        parents: ['Jack Herer', 'Green Crack'],
        unlocked: false,
        leafShape: 'narrow',
        budDensity: 'medium',
        needs: { place: 'outdoor' }
    },
    'Tangie': {
        color: [255, 200, 100],
        growthRate: 0.88,
        potency: 85,
        price: 43,
        flowering: 67,
        difficulty: 'medium',
        rarity: 'rare',
        parents: ['Sour Diesel', 'Jack Herer'],
        unlocked: false,
        leafShape: 'narrow',
        budDensity: 'loose',
        needs: {}
    },
    'Do-Si-Dos': {
        color: [210, 180, 240],
        growthRate: 0.82,
        potency: 93,
        price: 57,
        flowering: 70,
        difficulty: 'hard',
        rarity: 'epic',
        parents: ['Girl Scout Cookies', 'OG Kush'],
        unlocked: false,
        leafShape: 'medium',
        budDensity: 'very dense',
        needs: {}
    },
    'MAC (Miracle Alien Cookies)': {
        color: [200, 220, 255],
        growthRate: 0.77,
        potency: 96,
        price: 68,
        flowering: 74,
        difficulty: 'expert',
        rarity: 'legendary',
        parents: ['Wedding Cake', 'Gorilla Glue #4'],
        unlocked: false,
        leafShape: 'wide',
        budDensity: 'very dense',
        needs: { place: 'indoor' }
    },
    'Mimosa': {
        color: [255, 220, 150],
        growthRate: 0.84,
        potency: 91,
        price: 54,
        flowering: 68,
        difficulty: 'hard',
        rarity: 'epic',
        parents: ['Tangie', 'Purple Haze'],
        unlocked: false,
        leafShape: 'medium',
        budDensity: 'medium',
        needs: {}
    },
    'Gelatti': {
        color: [230, 190, 255],
        growthRate: 0.8,
        potency: 95,
        price: 64,
        flowering: 72,
        difficulty: 'expert',
        rarity: 'epic',
        parents: ['Gelato', 'Do-Si-Dos'],
        unlocked: false,
        leafShape: 'medium',
        budDensity: 'very dense',
        needs: {}
    },

    // === ULTRA RARE (Legendary Tier) ===
    'Godfather OG': {
        color: [160, 200, 140],
        growthRate: 0.75,
        potency: 98,
        price: 80,
        flowering: 78,
        difficulty: 'expert',
        rarity: 'legendary',
        parents: ['OG Kush', 'Chemdog'],
        unlocked: false,
        leafShape: 'wide',
        budDensity: 'very dense',
        needs: { place: 'indoor' }
    },
    'Bruce Banner': {
        color: [140, 255, 120],
        growthRate: 0.95,
        potency: 99,
        price: 85,
        flowering: 69,
        difficulty: 'expert',
        rarity: 'legendary',
        parents: ['OG Kush', 'Strawberry Cough'],
        unlocked: false,
        leafShape: 'medium',
        budDensity: 'very dense',
        needs: {}
    },
    'White Truffle': {
        color: [245, 240, 255],
        growthRate: 0.72,
        potency: 97,
        price: 90,
        flowering: 76,
        difficulty: 'expert',
        rarity: 'legendary',
        parents: ['Gorilla Glue #4', 'Wedding Cake'],
        unlocked: false,
        leafShape: 'wide',
        budDensity: 'very dense',
        needs: { frost: true }
    },
    'Forbidden Fruit': {
        color: [200, 100, 180],
        growthRate: 0.78,
        potency: 94,
        price: 66,
        flowering: 72,
        difficulty: 'expert',
        rarity: 'epic',
        parents: ['Granddaddy Purple', 'Zkittlez'],
        unlocked: false,
        leafShape: 'wide',
        budDensity: 'dense',
        needs: {}
    },
    'Biscotti': {
        color: [210, 200, 230],
        growthRate: 0.83,
        potency: 93,
        price: 61,
        flowering: 70,
        difficulty: 'hard',
        rarity: 'epic',
        parents: ['Gelato', 'Girl Scout Cookies'],
        unlocked: false,
        leafShape: 'medium',
        budDensity: 'very dense',
        needs: {}
    },
    'London Pound Cake': {
        color: [240, 210, 255],
        growthRate: 0.81,
        potency: 96,
        price: 72,
        flowering: 73,
        difficulty: 'expert',
        rarity: 'legendary',
        parents: ['Sunset Sherbet', 'Wedding Cake'],
        unlocked: false,
        leafShape: 'medium',
        budDensity: 'very dense',
        needs: { place: 'indoor' }
    },
    'Apple Fritter': {
        color: [220, 180, 160],
        growthRate: 0.82,
        potency: 92,
        price: 59,
        flowering: 71,
        difficulty: 'hard',
        rarity: 'epic',
        parents: ['Do-Si-Dos', 'Sour Diesel'],
        unlocked: false,
        leafShape: 'medium',
        budDensity: 'dense',
        needs: {}
    },
    'Ice Cream Cake': {
        color: [230, 220, 245],
        growthRate: 0.79,
        potency: 95,
        price: 67,
        flowering: 72,
        difficulty: 'expert',
        rarity: 'epic',
        parents: ['Wedding Cake', 'Gelato'],
        unlocked: false,
        leafShape: 'wide',
        budDensity: 'very dense',
        needs: { place: 'indoor' }
    },
    'Pink Rozay': {
        color: [255, 180, 220],
        growthRate: 0.8,
        potency: 94,
        price: 63,
        flowering: 71,
        difficulty: 'hard',
        rarity: 'epic',
        parents: ['Zkittlez', 'Sunset Sherbet'],
        unlocked: false,
        leafShape: 'medium',
        budDensity: 'dense',
        needs: {}
    },

    // === THE ULTIMATE STRAIN ===
    'CANNA GOLD': {
        color: [255, 215, 0],
        growthRate: 0.65,
        potency: 100,
        price: 150,
        flowering: 90,
        difficulty: 'master',
        rarity: 'mythic',
        parents: ['Runtz', 'White Truffle'],
        unlocked: false,
        leafShape: 'wide',
        budDensity: 'crystalline',
        needs: { place: 'indoor', health: 95, frostPlus: 'White Truffle' }
    },

    // === SECRET === (Found, never bred. Not shown or counted before that. See METEOR)
    'Meteor Haze': {
        color: [158, 112, 255],
        growthRate: 1.0,
        speed: 2, // Lives through its whole life this many times as fast as any other, see growthSpeed()
        frost: 0.95, // Resistance of its own, see frostResistance()
        potency: 96,
        price: 70,
        flowering: 72,
        difficulty: 'hard',
        rarity: 'secret',
        parents: null,
        secret: true,
        unlocked: false,
        leafShape: 'medium',
        budDensity: 'dense',
        needs: {}
    }
};
// The strains a collection is made up of, and those of them a player has
const ROSTER = Object.keys(strainDatabase).filter(name => !strainDatabase[name].secret);
const rosterFound = owner => owner.unlockedStrains.filter(name => !strainDatabase[name].secret);
const secretsFound = owner => owner.unlockedStrains.filter(name => strainDatabase[name].secret);
// Every strain this player may be told of
const strainsKnown = owner => [...ROSTER, ...secretsFound(owner)];

let availableStrains = Object.keys(strainDatabase).filter(s => strainDatabase[s].unlocked);
let unlockedStrains = ['Northern Lights', 'Sour Diesel', 'Purple Haze']; // Track what player has unlocked
const STARTER_STRAINS = ['Northern Lights', 'Sour Diesel', 'Purple Haze'];
let selectedStrain = null;
let growLocation = null; // 'indoor' or 'outdoor'

// === UI ELEMENTS ===
let buttons = [];
let notifications = [];
let notificationBounds = []; // Track notification positions for tap-to-clear

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// === PLANT VISUAL EFFECTS ===
// Everything here is derived on the fly from plant state, weather and the clock. Nothing is
// written back to a plant, saved, or drawn with random(), which the simulation relies on.

// Sprites cut from the effects atlas. x/y/w/h are atlas pixels, size is the cached width.
const FX_SPRITES = {
    glint: { x: 792, y: 179, w: 56, h: 56, size: 48 },
    flake: { x: 281, y: 656, w: 52, h: 54, size: 48 },
    drop: { x: 783, y: 741, w: 68, h: 70, size: 48 }
};
let fxSprites = null; // name -> small canvas; procedural until the atlas has loaded

function buildFxSprites(paint) {
    const built = {};
    for (let [name, r] of Object.entries(FX_SPRITES)) {
        const c = document.createElement('canvas');
        c.width = r.size;
        c.height = round(r.size * r.h / r.w);
        const ctx = c.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        paint(ctx, name, r, c.width, c.height);
        built[name] = c;
    }
    fxSprites = built;
}

function loadPlantFx() {
    buildFxSprites(paintFallbackSprite);
    const atlas = new Image();
    atlas.onload = () => {
        if (atlas.naturalWidth !== 1024 || atlas.naturalHeight !== 1024) return; // Not the 2 x 2 atlas we know
        buildFxSprites((ctx, name, r, w, h) => ctx.drawImage(atlas, r.x, r.y, r.w, r.h, 0, 0, w, h));
    };
    atlas.src = 'assets/canna-art/plant/canna-plant-fx-atlas.webp';
}

function paintFallbackSprite(ctx, name, r, w, h) {
    ctx.lineCap = 'round';
    ctx.translate(w / 2, h / 2);
    if (name === 'drop') {
        ctx.fillStyle = 'rgba(165, 210, 240, 0.75)';
        ctx.strokeStyle = 'rgba(240, 250, 255, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, w * 0.38, h * 0.42, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(-w * 0.12, -h * 0.18, w * 0.12, h * 0.07, -0.5, 0, Math.PI * 2);
        ctx.fill();
        return;
    }
    const arms = name === 'flake' ? 6 : 4;
    ctx.strokeStyle = name === 'flake' ? '#e3f3ff' : '#fff0c0';
    ctx.lineWidth = name === 'flake' ? 3 : 2.5;
    for (let i = 0; i < arms; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -h * 0.45);
        if (name === 'flake') {
            ctx.moveTo(-w * 0.1, -h * 0.36);
            ctx.lineTo(0, -h * 0.25);
            ctx.lineTo(w * 0.1, -h * 0.36);
        }
        ctx.stroke();
        ctx.rotate(Math.PI * 2 / arms);
    }
}

function drawFxSprite(name, x, y, size, alpha = 1, angle = 0) {
    const ctx = drawingContext;
    const sprite = fxSprites[name];
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
    ctx.restore();
}

// Frosted and plain art crossfade while a dusting settles or melts
function paintRimed(rime, paint) {
    if (rime < 1) paint(false);
    if (rime <= 0) return;
    const ctx = drawingContext;
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha = alpha * rime;
    paint(true);
    ctx.globalAlpha = alpha;
}

// Budgets per plant. Small screens get fewer sprites, no leaf flutter and no more than
// 12 moving particles in all; reduced motion gets none, but keeps every still cue.
function fxBudget() {
    const small = min(width, height) < 520;
    const total = reducedMotion.matches ? 0 : floor((small ? 12 : 32) * fxShare());
    return {
        sprites: small ? 5 : 10,
        flutter: !small && !reducedMotion.matches && fxLoad.level < 2,
        particles: min(small ? 4 : 8, floor(total / max(1, plants.length)))
    };
}

// Decoration gives way first. When frames run late for a while, effects thin out a level at a time;
// they come back after a long smooth spell. Presses and the simulation never depend on this.
const fxLoad = { level: 0, frame: 16, work: 5, slow: 0, fast: 0, wait: 20000, capped: 0 };
const FX_LEVELS = 3;
const SLOW_FRAME = 24, SMOOTH_FRAME = 18.5; // Milliseconds

// How much of the moving decoration to draw: 1 is all of it
const fxShare = () => [1, 0.6, 0.35, 0.2][fxLoad.level];

function updateFxLoad(dt) {
    if (!(dt > 0) || dt > 250) return; // Back from the background, not a slow frame
    const f = fxLoad;
    f.frame += (dt - f.frame) * min(1, dt / 500);
    if (f.capped && f.frame < f.capped * 1.25) return;
    f.capped = 0;
    f.slow = f.frame > SLOW_FRAME ? f.slow + dt : 0;
    f.fast = f.level && f.frame < SMOOTH_FRAME ? f.fast + dt : 0;
    if (f.slow > 1500) {
        f.slow = 0;
        if (f.level < FX_LEVELS) f.level++;
        else if (f.work < 8) { // Little to do and still late: the browser holds the rate down, as in low power mode
            f.capped = f.frame;
            f.level = 0;
        }
    } else if (f.fast > f.wait) {
        f.fast = 0;
        f.wait = min(f.wait * 2, 300000); // Longer each time, so it does not go back and forth
        f.level--;
    }
}

// Repeatable 0..1 noise, so details stay put from frame to frame
function fxNoise(seed, i) {
    const v = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453;
    return v - Math.floor(v);
}

const fxSeeds = new WeakMap(); // Plant -> seed, kept off the plant itself
let fxNextSeed = 1;
function fxSeed(plant) {
    if (!fxSeeds.has(plant)) fxSeeds.set(plant, fxNextSeed++);
    return fxSeeds.get(plant);
}

// Where light comes from: x is -1 (left) to 1 (right). Outdoors it follows the drawn sun or moon.
function plantLight(location) {
    if (location === 'indoor') return { x: 0.5, strength: 1, rgb: player.inventory.lights.power >= 150 ? '255, 240, 246' : '255, 226, 176', lamp: true };
    const sky = skyState();
    const day = max(0, sky.height);
    if (sky.height > 0) return { x: sky.sunX, strength: 0.25 + 0.75 * day, rgb: rgbCss(mixRgb([255, 190, 130], [255, 248, 205], day)).slice(5, -4) };
    return { x: sky.moonX, strength: 0.25 - 0.2 * sky.height, rgb: '190, 210, 255' };
}

// What the plant should show right now. Thresholds match Plant.updateColor().
const FEED_LETTERS = { nitrogen: 'N', phosphorus: 'P', potassium: 'K' };
const lowestFeed = n => Object.keys(FEED_LETTERS).reduce((a, b) => n[b] < n[a] ? b : a);

function plantCues(plant) {
    const sinceWater = gameTime - plant.lastWatered;
    const n = plant.nutrients;
    const frosty = plant.location === 'outdoor' && weather.current === 'frost';
    return {
        watered: plant.lastWatered > 0 && sinceWater >= 0 && sinceWater < 90 ? 1 - sinceWater / 90 : 0,
        rain: plant.location === 'outdoor' && weather.current === 'rainy',
        frost: frosty,
        rime: plant.location === 'outdoor' ? air ? air.dust : +frosty : 0, // 0..1, how white it looks
        dry: plant.water < 20,
        soaked: plant.water > 90,
        lacking: min(n.nitrogen, n.phosphorus, n.potassium) < 30 ? lowestFeed(n) : null, // The one the panel asks for
        pests: plant.pests > 40,
        weak: plant.health < 45,
        ready: plant.stage === 'harvest'
    };
}

// === PESTS ===
// How bad an infestation is, in a word, worst first. Over 40% is where a plant needs treating.
const PEST_BANDS = [
    { over: 70, name: 'Severe', short: 'SEV' },
    { over: 40, name: 'Heavy', short: 'HEAVY' },
    { over: 20, name: 'Medium', short: 'MED' },
    { over: 0, name: 'Light', short: 'LIGHT' }
];
const pestBand = pests => PEST_BANDS.find(band => pests > band.over) || null;
const pestPercent = pests => `${pests > 0 ? max(1, floor(pests)) : 0}%`; // A few left is never 0%

// View only from here on. One insect for every 13%, so what a spray removes shows as insects gone.
const pestCount = pests => pests > 0 ? min(8, 1 + floor(pests / 13)) : 0;
const PESTS_MOVING = 15; // Most that walk at once, over all trays. The others sit still, and keep swaying with the plant.
// Where each insect lives. Fixed, so that they hold their places: a leaf by its node, side and kind,
// or the main stem at a share of its height.
const PEST_SPOTS = [
    { node: 2, side: 1 }, { stem: 0.42 }, { node: 0, side: -1 }, { node: 2, side: -1, shoot: true },
    { node: 4, side: 1 }, { node: 0, side: 1 }, { stem: 0.2 }, { node: 2, side: -1 }
];
const BITES = [[-1, 0.62], [1, 0.45], [1, 0.8]]; // On the leaflets beside the middle one: side and how far along

const SPRAY_MS = 1300;
const sprays = new WeakMap(); // Plant -> { before, after, at }: a treatment being shown

function sprayOn(plant) {
    const spray = sprays.get(plant);
    const share = spray ? ((photo ? photo.at : millis()) - spray.at) / SPRAY_MS : 1;
    return share < 1 ? { ...spray, share } : null;
}

// The level on the plant's tag: it runs down while the spray settles
function pestShown(plant) {
    const spray = sprayOn(plant);
    if (!spray || reducedMotion.matches) return plant.pests;
    return lerp(spray.before, plant.pests, constrain((spray.share - 0.2) / 0.6, 0, 1));
}

// How far each insect has walked, in steps, kept off the plant and never saved. Counted up rather than
// worked out from the time, so one that stops or starts does so where it is.
const pestWalks = new WeakMap(); // Plant -> { t, steps: [] }
const ladybugWalks = new WeakMap(); // The same for its ladybug, the only one in hers
const PEST_STEP = { turn: 0.9, moving: 0.68 }; // Radians round its path each step, and the share of a step spent moving

// Every insect goes round and round: up one edge of a leaf or stem, over the end and down the other.
// Returns the angle round that path, and whether it is walking just now.
function pestWalk(walks, plant, k) {
    const steps = (walks.get(plant) || { steps: [] }).steps[k] || 0;
    const part = (steps % 1) / PEST_STEP.moving;
    return { round: (floor(steps) + smooth01(min(1, part))) * PEST_STEP.turn + k * 2.4 + fxSeed(plant), walking: part > 0 && part < 1 };
}

// Trays with insects on them share the ones that may move
function pestsMoving() {
    return floor(PESTS_MOVING / max(1, plants.filter(plant => plant.pests > 0).length));
}

// Sprites one unit square, the insect facing up. Pale with a dark outline, to be seen on any leaf.
function pestSprite(name, px) {
    return plantSprite(name, px, ctx => {
        ctx.translate(0.5, 0.5);
        if (name === 'mist') {
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.5);
            for (let [at, a] of [[0, 0.95], [0.5, 0.5], [1, 0]]) g.addColorStop(at, `rgba(232, 248, 246, ${a})`);
            ctx.fillStyle = g;
            ctx.fillRect(-0.5, -0.5, 1, 1);
            return;
        }
        if (name === 'bite') {
            // A ragged hole with a dry edge
            const hole = size => {
                ctx.beginPath();
                for (let i = 0; i < 9; i++) {
                    const r = size * (0.7 + 0.3 * fxNoise(61, i));
                    ctx.lineTo(cos(i / 9 * TWO_PI) * r, sin(i / 9 * TWO_PI) * r * 0.8);
                }
                ctx.closePath();
                ctx.fill();
            };
            ctx.fillStyle = 'rgb(206, 172, 96)';
            hole(0.5);
            ctx.fillStyle = 'rgb(66, 42, 20)';
            hole(0.38);
            return;
        }
        if (name.startsWith('ladybug')) return paintLadybug(ctx, 0, 0, name === 'ladybug-step' ? 0.07 : 0);
        const dark = 'rgb(38, 26, 20)';
        ctx.beginPath();
        for (let side of [-1, 1]) {
            for (let [y, to] of [[-0.12, -0.26], [0.03, 0.05], [0.16, 0.36]]) {
                ctx.moveTo(side * 0.12, y);
                ctx.lineTo(side * 0.42, to);
            }
            ctx.moveTo(side * 0.06, -0.28);
            ctx.lineTo(side * 0.2, -0.46);
        }
        for (let [colour, wide] of [['rgba(255, 252, 226, 0.6)', 0.17], [dark, 0.08]]) { // A pale rim, for dark leaves
            ctx.strokeStyle = colour;
            ctx.lineWidth = wide;
            ctx.stroke();
        }
        ctx.fillStyle = 'rgb(214, 236, 150)';
        ctx.beginPath(); // Narrow head, round abdomen
        ctx.moveTo(0, -0.34);
        ctx.bezierCurveTo(0.14, -0.34, 0.12, -0.14, 0.2, 0.02);
        ctx.bezierCurveTo(0.3, 0.3, 0.12, 0.42, 0, 0.42);
        ctx.bezierCurveTo(-0.12, 0.42, -0.3, 0.3, -0.2, 0.02);
        ctx.bezierCurveTo(-0.12, -0.14, -0.14, -0.34, 0, -0.34);
        ctx.fill();
        ctx.stroke();
        ctx.lineWidth = 0.04;
        ctx.strokeStyle = 'rgba(112, 146, 62, 0.8)';
        ctx.beginPath();
        for (let [y, w] of [[-0.1, 0.08], [0.12, 0.16]]) { // Segments
            ctx.moveTo(-w, y);
            ctx.quadraticCurveTo(0, y + 0.06, w, y);
        }
        ctx.stroke();
    });
}

// === PLANT ARTWORK ===
// Fan leaves and flowers are painted once into small canvases and reused until their colour,
// lit side or condition changes. Plant.shape() decides where they go; nothing here touches a plant.

// How each strain's leafShape reads as a whole plant. width is a leaflet's half-width for a middle
// leaflet of length 1; low and high are the canopy's spread at the bottom and top; lift is the
// upward angle of the side shoots.
const PLANT_FORMS = {
    wide: { leaflets: 7, width: 0.15, size: 1.05, low: 1, high: 0.34, lift: 0.28 },
    medium: { leaflets: 7, width: 0.115, size: 1, low: 0.9, high: 0.32, lift: 0.45 },
    narrow: { leaflets: 9, width: 0.072, size: 1.1, low: 0.68, high: 0.34, lift: 0.7 }
};
// Leaflets from the middle outwards: [angle, length]
const LEAFLETS = {
    5: [[0, 1], [0.66, 0.8], [1.42, 0.5]],
    7: [[0, 1], [0.52, 0.88], [1.07, 0.66], [1.75, 0.4]],
    9: [[0, 1], [0.4, 0.92], [0.83, 0.76], [1.32, 0.55], [1.95, 0.34]]
};
// How a strain's budDensity reads: spread is a cola's half-width for a length of 1, rows how many
// tiers of clusters it stacks, nug a cluster's size against the width there (small ones leave the
// stem showing between them), resin the trichomes on each bract
const FLOWER_FORMS = {
    'loose': { spread: 0.23, rows: 3, nug: 0.62, resin: 1 },
    'medium': { spread: 0.26, rows: 3, nug: 0.74, resin: 1.3 },
    'dense': { spread: 0.29, rows: 4, nug: 0.76, resin: 1.6 },
    'very dense': { spread: 0.33, rows: 4, nug: 0.84, resin: 2 },
    'crystalline': { spread: 0.33, rows: 4, nug: 0.84, resin: 5 }
};

// The main cola is drawn much larger, so it stacks more, smaller clusters
const topCola = form => ({ ...form, rows: form.rows + 1, nug: form.nug * 0.92 });

// Artwork is lit from one side only; the scene's own light is laid over it afterwards
const ART_LIGHT = '255, 250, 226';

const plantArt = new Map(); // key -> canvas
function plantSprite(key, px, paint) {
    // The next size up from what the screen needs, so a growing plant rarely repaints
    const size = [48, 72, 108, 160, 240, 360].find(s => s >= px) || 480;
    const id = `${size}|${key}`;
    let sprite = plantArt.get(id);
    if (!sprite) {
        if (plantArt.size >= 300) plantArt.clear();
        sprite = document.createElement('canvas');
        sprite.width = sprite.height = size;
        const ctx = sprite.getContext('2d');
        ctx.scale(size, size);
        ctx.lineCap = ctx.lineJoin = 'round';
        paint(ctx, size);
        plantArt.set(id, sprite);
    }
    return sprite;
}

// Healthy colours for a strain. The database colours are pale tints, so they are deepened and laid
// over green: strongly purple strains turn purple all over, the rest keep green leaves and carry
// their colour in the flowers.
function strainTones(base) {
    const spread = max(...base) - min(...base);
    const mean = (base[0] + base[1] + base[2]) / 3;
    const vivid = base.map(v => constrain(mean + (v - mean) * constrain(130 / max(1, spread), 1, 2.5), 0, 255));
    const cool = base[2] > base[1]; // Purple, pink or blue
    return {
        leaf: mixRgb([52, 128, 50], vivid.map(v => v * 0.68), cool ? (spread / max(...base) > 0.42 ? 0.74 : 0.14) : 0.36),
        flower: mixRgb([170, 200, 118], vivid.map(v => v * 0.92), cool ? 0.66 : 0.55)
    };
}

const cssRgb = (c, k = 1, a = 1) => `rgba(${c.map(v => constrain(round(v * k), 0, 255)).join(', ')}, ${a})`;

// One serrated leaflet from (0, 0) to (0, -len). side: 1 right half, -1 left half, 0 both.
function leafletPath(len, halfWidth, side) {
    const teeth = 7;
    const edge = dir => {
        const points = [];
        for (let i = 1; i <= teeth; i++) {
            const t = i / (teeth + 1);
            const w = halfWidth * pow(sin(PI * pow(t, 0.8)), 0.85);
            points.push([dir * w, -t * len], [dir * w * 0.74, -(t + 0.015) * len]);
        }
        return points;
    };
    const path = new Path2D();
    path.moveTo(0, 0);
    if (side >= 0) edge(1).forEach(([x, y]) => path.lineTo(x, y));
    path.lineTo(0, -len);
    if (side <= 0) edge(-1).reverse().forEach(([x, y]) => path.lineTo(x, y));
    path.closePath();
    return path;
}

function paintLeaflet(ctx, len, halfWidth, color, lit) {
    const both = leafletPath(len, halfWidth, 0);
    ctx.fillStyle = cssRgb(color, 0.92);
    ctx.fill(both);
    // Folded along the midrib: one half faces the light, the other falls away
    ctx.fillStyle = cssRgb(color, 0.62, 0.75);
    ctx.fill(leafletPath(len, halfWidth, -lit));
    ctx.fillStyle = `rgba(${ART_LIGHT}, 0.18)`;
    ctx.fill(leafletPath(len, halfWidth, lit));
    ctx.strokeStyle = cssRgb(color, 0.38, 0.9);
    ctx.lineWidth = 0.02;
    ctx.stroke(both);

    ctx.strokeStyle = cssRgb(mixRgb(color, [240, 255, 205], 0.55), 1, 0.45);
    ctx.lineWidth = 0.011;
    ctx.beginPath();
    for (let t = 0.2; t < 0.8; t += 0.14) {
        for (let side of [-1, 1]) {
            ctx.moveTo(0, -t * len);
            ctx.lineTo(side * halfWidth * 0.62, -(t + 0.1) * len);
        }
    }
    ctx.stroke();
    ctx.strokeStyle = cssRgb(mixRgb(color, [240, 255, 205], 0.62));
    ctx.lineWidth = 0.028;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -len * 0.93);
    ctx.stroke();
}

// Fan leaf: the leaflets meet at (0, 0) and the middle one is 1 long. Only the top of
// the square, down to LEAF_BOX.used, has anything in it.
const LEAF_BOX = { size: 2.1, x: 1.05, y: 1.05, used: 1.4 };
function leafSprite(px, count, halfWidth, color, lit, { scorched, bitten, frost }) {
    const key = ['leaf', count, halfWidth, color.map(round), lit, scorched, bitten, frost].join('|');
    return plantSprite(key, px * LEAF_BOX.size, ctx => {
        ctx.scale(1 / LEAF_BOX.size, 1 / LEAF_BOX.size);
        ctx.translate(LEAF_BOX.x, LEAF_BOX.y);
        // Outermost first, so the middle leaflet lies on top
        for (let [angle, len] of [...LEAFLETS[count]].reverse()) {
            for (let side of angle ? [-1, 1] : [1]) {
                ctx.save();
                ctx.rotate(angle * side);
                paintLeaflet(ctx, len, halfWidth * (0.55 + 0.45 * len), color, lit);
                if (scorched) {
                    ctx.fillStyle = 'rgba(112, 66, 30, 0.9)';
                    ctx.save();
                    ctx.clip(leafletPath(len, halfWidth * (0.55 + 0.45 * len), 0));
                    ctx.fillRect(-1, -len, 2, len * 0.24);
                    ctx.restore();
                }
                if (frost) {
                    const outline = leafletPath(len, halfWidth * (0.55 + 0.45 * len), 0);
                    ctx.fillStyle = 'rgba(214, 236, 255, 0.4)';
                    ctx.fill(outline);
                    ctx.strokeStyle = 'rgba(245, 251, 255, 0.95)';
                    ctx.lineWidth = 0.03;
                    ctx.stroke(outline);
                }
                ctx.restore();
            }
        }
        if (bitten) {
            ctx.fillStyle = 'rgba(48, 30, 18, 0.85)';
            for (let [x, y, r] of [[0.03, -0.45, 0.06], [-0.26, -0.42, 0.05], [0.36, -0.34, 0.055], [0.02, -0.72, 0.04]]) {
                ctx.beginPath();
                ctx.arc(x, y, r, 0, TWO_PI);
                ctx.fill();
            }
        }
    });
}

// Female cola: base at (0, 0), tip at (0, -1). A stack of nug clusters, each a fan of pointed
// bracts, with small sugar leaves, pistils and resin. Everything is placed by fixed noise and
// painted once. ripeness runs 0 to 1, and only a harvest-ready plant reaches 1.
const COLA_BOX = { size: 1.3, x: 0.65, y: 1.17 };

// Where the clusters sit, topmost first so that lower ones overlap the feet of those above
function colaClusters(form, ripeness, noise) {
    const swell = lerp(0.6, 1, ripeness);
    // Cone with a rounded shoulder near the bottom
    const spreadAt = u => form.spread * (u < 0.2 ? 0.8 + u : 1 - 0.72 * pow((u - 0.2) / 0.8, 1.4));
    const clusters = [];
    const add = (x, u, r, tilt) => clusters.push({ x, y: -0.1 - u * 0.72, r, tilt, u, n: clusters.length });
    add(0, 1, form.spread * form.nug * 0.8 * swell, 0);
    for (let row = form.rows - 1; row >= 0; row--) {
        const u = row / form.rows;
        const wide = spreadAt(u);
        const r = i => wide * form.nug * swell * (0.84 + noise(row * 7 + i) * 0.34); // Uneven, so no side is straight
        for (let side of row % 2 ? [-1, 1] : [1, -1]) {
            const k = side > 0 ? 1 : 2;
            add(side * wide * 0.52 * lerp(0.8, 1, ripeness), u + (noise(row * 7 + k + 2) - 0.5) * 0.5 / form.rows, r(k), side * 0.62);
        }
        add((noise(row * 7 + 5) - 0.5) * wide * 0.4, u + 0.3 / form.rows, r(6), (noise(row * 7 + 6) - 0.5) * 0.4);
    }
    return clusters;
}

// One bract of length 1 from (0, 0) to its point at (0, -1), shared by them all
const BRACT = new Path2D('M0 -1 C0.187 -0.74 0.425 -0.3 0.17 0 Q0 0.12 -0.17 0 C-0.425 -0.3 -0.187 -0.74 0 -1');

function colaSprite(px, variant, form, color, leafColor, ripeness, lit, frost) {
    const key = ['cola', variant, form.rows, form.nug, form.resin, color.map(round), leafColor.map(round), ripeness, lit, frost].join('|');
    return plantSprite(key, px * COLA_BOX.size, (ctx, size) => {
        const noise = i => fxNoise(variant * 3.7 + 1, i);
        const dot = COLA_BOX.size / size; // One device pixel. Small sprites get fewer, bolder strokes.
        const small = size < 110;
        const thick = (width, least) => max(width, least * dot);
        ctx.scale(1 / COLA_BOX.size, 1 / COLA_BOX.size);
        ctx.translate(COLA_BOX.x, COLA_BOX.y);
        const clusters = colaClusters(form, ripeness, noise);
        const green = mixRgb(leafColor, color, 0.35);

        const sugarLeaf = (c, angle, len) => {
            ctx.save();
            ctx.translate(c.x, c.y);
            ctx.rotate(angle);
            paintLeaflet(ctx, len, len * 0.15, green, lit);
            // Resin silvers the tips once ripe
            if (ripeness > 0.5) {
                ctx.strokeStyle = 'rgba(255, 250, 226, 0.5)';
                ctx.lineWidth = thick(0.012, 0.7);
                ctx.beginPath();
                ctx.moveTo(len * 0.04, -len * 0.7);
                ctx.lineTo(0, -len);
                ctx.stroke();
            }
            ctx.restore();
        };

        ctx.strokeStyle = cssRgb(leafColor, 0.55);
        ctx.lineWidth = 0.045;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -0.8);
        ctx.stroke();
        for (let c of clusters) {
            if (abs(c.tilt) < 0.5) continue; // One from under each side cluster, shorter towards the tip
            const len = (0.13 + form.spread * 0.6 - 0.12 * c.u) * (0.8 + noise(c.n + 10) * 0.45);
            sugarLeaf(c, Math.sign(c.tilt) * (1.35 - 0.55 * c.u + (noise(c.n + 30) - 0.5) * 0.4), len);
        }

        // Strain colour with some greener bracts, each in four steps from shaded to lit
        const bodies = [0.03, 0.15, 0.27].map(mix => [0, 1, 2, 3].map(step => {
            const tone = mixRgb(color, green, mix), facing = step / 3;
            const body = ctx.createLinearGradient(0, 0, 0, -1);
            body.addColorStop(0, cssRgb(tone, 0.56 + 0.16 * facing));
            body.addColorStop(0.55, cssRgb(tone, 0.9 + 0.2 * facing));
            body.addColorStop(1, cssRgb(mixRgb(tone, [255, 252, 220], 0.24 + 0.16 * ripeness), 1.02 + 0.12 * facing));
            return body;
        }));
        const edge = cssRgb(color, 0.34, small ? 0.6 : 0.85);
        const outline = thick(0.009, 0.6);
        const bracts = [];
        const fan = small ? [-1.15, 1.15, -0.5, 0.5, 0] : [-1.5, 1.5, -1.1, 1.1, -0.72, 0.72, -0.35, 0.35, 0];
        const front = small ? [0] : [-1, 1, -0.45, 0.5, 0];
        for (let c of clusters) {
            const own = [];
            const place = (spread, len, drop, i) => own.push({
                x: c.x + sin(c.tilt) * -drop, y: c.y + drop,
                angle: c.tilt + spread + (noise(c.n * 17 + i + 100) - 0.5) * 0.24,
                len: c.r * len * (0.88 + noise(c.n * 17 + i + 300) * 0.28),
                n: c.n * 17 + i, crest: i < 9 && abs(spread) < 0.6, r: c.r // crest: stands at the top of its cluster
            });
            fan.forEach((a, i) => place(a, 1.18 - abs(a) * 0.14, 0, i));
            front.forEach((a, i) => place(a, 0.74, c.r * (0.3 + 0.1 * (i % 2)), i + 9));

            // The dark hollow behind each cluster is what separates it from its neighbours
            ctx.fillStyle = cssRgb(color, 0.3, 0.45 + 0.2 * ripeness);
            ctx.beginPath();
            ctx.ellipse(c.x, c.y - c.r * 0.2, c.r * 0.78, c.n ? c.r * 0.92 : c.r * 0.6, c.tilt, 0, TWO_PI);
            ctx.fill();
            ctx.strokeStyle = edge;
            for (let b of own) {
                const facing = 0.5 + 0.5 * constrain((b.x / form.spread + sin(b.angle) * 0.6) * lit, -1, 1);
                ctx.save();
                ctx.translate(b.x, b.y);
                ctx.rotate(b.angle);
                ctx.scale(small ? b.len * 1.15 : b.len, b.len);
                ctx.fillStyle = bodies[floor(noise(b.n + 500) * 2.99)][round(facing * 3)];
                ctx.fill(BRACT);
                ctx.lineWidth = outline / b.len;
                ctx.stroke(BRACT);
                ctx.restore();
            }
            bracts.push(...own);
        }

        // Shade the far side of the whole flower and its foot
        ctx.globalCompositeOperation = 'source-atop';
        const shade = ctx.createLinearGradient(-lit * form.spread, 0, lit * form.spread, 0);
        shade.addColorStop(0, 'rgba(12, 20, 30, 0.3)');
        shade.addColorStop(0.55, 'rgba(12, 20, 30, 0)');
        shade.addColorStop(1, `rgba(${ART_LIGHT}, 0.16)`);
        ctx.fillStyle = shade;
        ctx.fillRect(-1, -1.3, 2, 1.6);
        ctx.globalCompositeOperation = 'source-over';

        paintPistils(ctx, bracts, small ? 1.9 : 1, ripeness, noise, thick); // Small sprites have fewer bracts to carry them
        paintTrichomes(ctx, bracts, form, ripeness, lit, noise, thick);
        if (frost) paintBudFrost(ctx, bracts, noise, thick);
    });
}

const bractTip = (b, along = 1) => [b.x + sin(b.angle) * b.len * along, b.y - cos(b.angle) * b.len * along];

// Curled hairs from the bract tips: long and cream while flowering, copper and drawn in when ripe
function paintPistils(ctx, bracts, share, ripeness, noise, thick) {
    const hairs = new Path2D();
    for (let b of bracts) {
        if (noise(b.n + 700) > share * lerp(0.24, 0.15, ripeness)) continue;
        const [x, y] = bractTip(b, 0.75);
        for (let side of [-1, 1]) {
            const lean = b.angle * 0.8 + side * (0.4 + noise(b.n + 740 + side) * 0.6);
            const len = b.r * lerp(1.05, 0.62, ripeness) * (0.7 + noise(b.n + 780 + side) * 0.6);
            const curl = side * len * 0.35 * ripeness;
            // Held inside COLA_BOX, so none is cut off at the sprite's edge
            const ex = constrain(x + sin(lean) * len, -0.6 - min(0, curl), 0.6 - max(0, curl));
            const ey = constrain(y - cos(lean) * len, -1.08, 0.06);
            hairs.moveTo(x, y);
            hairs.bezierCurveTo(x + sin(b.angle) * len * 0.5, y - len * 0.45, ex + curl, ey - len * 0.1, ex + curl * 0.4, ey + len * 0.12 * ripeness);
        }
    }
    ctx.strokeStyle = cssRgb(mixRgb([176, 150, 96], [104, 40, 12], ripeness), 1, 0.65);
    ctx.lineWidth = thick(0.017, 1.3);
    ctx.stroke(hairs);
    ctx.strokeStyle = cssRgb(mixRgb([255, 246, 214], [226, 116, 44], ripeness));
    ctx.lineWidth = thick(0.009, 0.75);
    ctx.stroke(hairs);
}

// Resin: warm, round, pin-sized heads scattered along the lit edges of the bracts
function paintTrichomes(ctx, bracts, form, ripeness, lit, noise, thick) {
    const each = form.resin * (0.2 + 0.8 * ripeness);
    const r = thick(0.0055, 0.5);
    ctx.fillStyle = `rgba(255, 252, 232, ${0.6 + 0.3 * ripeness})`;
    ctx.beginPath();
    for (let b of bracts) {
        for (let i = 0; i < each; i++) {
            if (each - i < noise(b.n * 5 + i + 900)) break; // The fraction left over is a chance
            const t = 0.3 + noise(b.n * 5 + i + 1400) * 0.62;
            const off = lit * b.len * 0.36 * (1 - t) * (0.2 + noise(b.n * 5 + i + 1900) * 1.1);
            const x = b.x + sin(b.angle) * b.len * t + cos(b.angle) * off;
            const y = b.y - cos(b.angle) * b.len * t + sin(b.angle) * off;
            ctx.moveTo(x + r, y);
            ctx.arc(x, y, r * (0.8 + noise(b.n + i + 2400) * 0.5), 0, TWO_PI);
        }
    }
    ctx.fill();
}

// Frost: a cool wash and silver rime along the edges that face up, never dots like resin
function paintBudFrost(ctx, bracts, noise, thick) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(190, 216, 246, 0.3)';
    ctx.fillRect(-1, -1.3, 2, 1.6);
    ctx.globalCompositeOperation = 'source-over';
    const rime = new Path2D(), needles = new Path2D();
    for (let b of bracts) {
        if (!b.crest || cos(b.angle) < 0.4) continue;
        const [tx, ty] = bractTip(b);
        for (let side of [-1, 1]) { // Both shoulders of the bract, down from its point
            const at = (along, off) => [b.x + sin(b.angle) * b.len * along + cos(b.angle) * off * side, b.y - cos(b.angle) * b.len * along + sin(b.angle) * off * side];
            rime.moveTo(tx, ty);
            rime.quadraticCurveTo(...at(0.82, b.len * 0.14), ...at(0.62, b.len * 0.27));
        }
        if (noise(b.n + 2900) < 0.3) for (let lean of [-0.6, 0, 0.6]) {
            const len = b.len * 0.2;
            needles.moveTo(tx, ty);
            needles.lineTo(tx + sin(b.angle * 0.5 + lean) * len, max(-1.12, ty - cos(b.angle * 0.5 + lean) * len));
        }
    }
    ctx.strokeStyle = 'rgba(226, 239, 255, 0.92)';
    ctx.lineWidth = thick(0.012, 0.85);
    ctx.stroke(rime);
    ctx.lineWidth = thick(0.007, 0.6);
    ctx.stroke(needles);
}

// Male flowers: a loose cluster hanging from (0, 0), 1 deep. Round sacs, then open pale petals.
const SAC_BOX = { size: 1.3, x: 0.65, y: 0.12 };
function sacSprite(px, variant, open, lit, frost) {
    const key = ['sacs', variant, open, lit, frost].join('|');
    return plantSprite(key, px * SAC_BOX.size, ctx => {
        const noise = i => fxNoise(variant * 5.3 + 2, i);
        ctx.scale(1 / SAC_BOX.size, 1 / SAC_BOX.size);
        ctx.translate(SAC_BOX.x, SAC_BOX.y);
        const sacs = [[-0.2, 0.2], [0.21, 0.24], [0, 0.34], [-0.36, 0.42], [0.36, 0.48], [-0.15, 0.56], [0.17, 0.64], [-0.3, 0.74], [0.02, 0.84]]
            .map(([x, y], i) => [x + (noise(i) - 0.5) * 0.08, y + (noise(i + 20) - 0.5) * 0.06]);
        ctx.strokeStyle = 'rgb(128, 150, 84)';
        ctx.lineWidth = 0.035;
        ctx.beginPath();
        for (let [x, y] of sacs) {
            ctx.moveTo(0, max(0, y - 0.32));
            ctx.quadraticCurveTo(x * 0.5, y - 0.26, x, y - 0.08);
        }
        ctx.moveTo(0, 0);
        ctx.lineTo(0, 0.6);
        ctx.stroke();
        sacs.forEach(([x, y], i) => {
            ctx.save();
            ctx.translate(x, y);
            if (open && i % 2 === 0) {
                ctx.fillStyle = 'rgb(236, 236, 188)';
                ctx.strokeStyle = 'rgba(126, 132, 70, 0.9)';
                ctx.lineWidth = 0.016;
                for (let k = 0; k < 5; k++) {
                    ctx.rotate(TWO_PI / 5);
                    ctx.beginPath();
                    ctx.ellipse(0, -0.095, 0.045, 0.1, 0, 0, TWO_PI);
                    ctx.fill();
                    ctx.stroke();
                }
                ctx.fillStyle = 'rgb(226, 190, 70)';
                ctx.beginPath();
                ctx.arc(0, 0, 0.05, 0, TWO_PI);
                ctx.fill();
            } else {
                ctx.fillStyle = 'rgb(186, 204, 112)';
                ctx.strokeStyle = 'rgba(92, 112, 50, 0.95)';
                ctx.lineWidth = 0.022;
                ctx.beginPath();
                ctx.ellipse(0, 0, 0.1, 0.13, 0, 0, TWO_PI);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = `rgba(${ART_LIGHT}, 0.6)`;
                ctx.beginPath();
                ctx.ellipse(lit * 0.035, -0.04, 0.03, 0.05, 0, 0, TWO_PI);
                ctx.fill();
            }
            ctx.restore();
        });
        if (frost) {
            ctx.globalCompositeOperation = 'source-atop';
            ctx.fillStyle = 'rgba(222, 240, 255, 0.4)';
            ctx.fillRect(-1, -0.2, 2, 1.5);
        }
    });
}

// === CALENDAR, SKY AND SEASONS ===
// All of this is read from the two existing clocks and never saved. gameTime counts days and
// seasons; dayNightCycle turns the sky, where sin() is the sun's height: 0 sunrise, PI sunset.
// Seasons are scenery only: weather, frost, growth and prices do not look at them.
const DAY_TICKS = 180; // gameTime in one calendar day
const SKY_LAP_TICKS = 1500; // Clock steps from one sunrise to the next: 25 seconds. Outdoor plants get the same light on average at any length.
const SEASON_DAYS = 10;

// Colours are [r, g, b]. sky tints the sky. tree is null when branches are bare.
const SEASONS = [
    { name: 'Spring', icon: 'blossom', note: 'Fresh growth and blossom', sky: [255, 246, 252], farHill: [96, 150, 112], nearHill: [118, 176, 104],
      grass: [104, 190, 62], soil: [104, 70, 38], tree: [240, 170, 200], litter: [[255, 255, 255], [255, 150, 200], [255, 225, 90]], snow: 0 },
    { name: 'Summer', icon: 'sun', note: 'Deep green fields', sky: [226, 246, 255], farHill: [66, 124, 84], nearHill: [82, 146, 72],
      grass: [74, 158, 34], soil: [112, 74, 36], tree: [52, 120, 44], litter: [[255, 210, 40], [255, 235, 120], [230, 110, 60]], snow: 0 },
    { name: 'Autumn', icon: 'leaf', note: 'Gold and russet hills', sky: [255, 230, 196], farHill: [150, 112, 72], nearHill: [190, 128, 56],
      grass: [168, 146, 52], soil: [92, 58, 34], tree: [214, 106, 34], litter: [[214, 96, 30], [236, 160, 44], [160, 62, 30]], snow: 0 },
    { name: 'Winter', icon: 'frost', note: 'Snow on the fields', sky: [236, 240, 250], farHill: [176, 194, 212], nearHill: [214, 226, 238],
      grass: [226, 236, 244], soil: [86, 72, 68], tree: null, litter: [[255, 255, 255], [236, 244, 252], [205, 220, 236]], snow: 1 }
];

const PHASES = {
    dawn: { name: 'Dawn', icon: 'dawn' }, day: { name: 'Daytime', icon: 'sun' },
    dusk: { name: 'Dusk', icon: 'dusk' }, night: { name: 'Night', icon: 'moon' }
};
const TWILIGHT = 0.45; // Dawn and dusk are while the sun's height is within this of the horizon

// Sky top, sky horizon, and the light that falls on the scene
const SKY = {
    dawn: { top: [118, 134, 204], low: [255, 196, 158], light: [255, 228, 214] },
    day: { top: [87, 167, 230], low: [175, 216, 242], light: [255, 255, 255] },
    dusk: { top: [104, 66, 132], low: [255, 146, 78], light: [255, 206, 172] },
    night: { top: [10, 15, 45], low: [70, 92, 154], light: [150, 166, 218] }
};

function mixRgb(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function smooth01(t) {
    t = constrain(t, 0, 1);
    return t * t * (3 - 2 * t);
}

function seasonIndex(time = gameTime) {
    return floor(time / (DAY_TICKS * SEASON_DAYS)) % SEASONS.length;
}

// This season's colours, easing over from the last season's during its first half day
function seasonPalette() {
    const now = SEASONS[seasonIndex()];
    const into = gameTime % (DAY_TICKS * SEASON_DAYS);
    const t = gameTime < DAY_TICKS * SEASON_DAYS ? 1 : smooth01(into / (DAY_TICKS / 2));
    if (t >= 1) return { ...now, treeAlpha: now.tree ? 1 : 0 };
    const was = SEASONS[(seasonIndex() + SEASONS.length - 1) % SEASONS.length];
    const mixed = { ...now, snow: was.snow + (now.snow - was.snow) * t };
    for (let key of ['sky', 'farHill', 'nearHill', 'grass', 'soil']) mixed[key] = mixRgb(was[key], now[key], t);
    mixed.litter = now.litter.map((c, i) => mixRgb(was.litter[i], c, t));
    mixed.tree = mixRgb(was.tree || now.tree, now.tree || was.tree, t);
    mixed.treeAlpha = (was.tree ? 1 - t : 0) + (now.tree ? t : 0);
    return mixed;
}

// The part of the day. The sky, the top bar, the music and the dawn sounds all go by this one.
function skyPhase() {
    const height = sin(dayNightCycle);
    return abs(height) < TWILIGHT ? (cos(dayNightCycle) > 0 ? 'dawn' : 'dusk') : height > 0 ? 'day' : 'night';
}

// Phase, colours and sun/moon positions for one moment. sunX and moonX run from -1 (left) to 1.
function skyState() {
    const height = sin(dayNightCycle);
    const rising = cos(dayNightCycle) > 0;
    const phase = skyPhase();

    // Full twilight at the horizon, giving way smoothly to day above and night below
    const twilight = 1 - smooth01(abs(height) / 0.7);
    const base = height > 0 ? SKY.day : SKY.night;
    const glow = rising ? SKY.dawn : SKY.dusk;
    const sky = { phase, height };
    for (let key of ['top', 'low', 'light']) sky[key] = mixRgb(base[key], glow[key], twilight);

    // Sun and moon share one arc, half a cycle apart. With reduced motion they stay put and fade.
    const still = reducedMotion.matches;
    const angle = ((dayNightCycle % TWO_PI) + TWO_PI) % TWO_PI;
    const across = a => (a > PI * 1.5 ? a - TWO_PI : a) / PI * 2 - 1;
    sky.sunX = still ? 0 : across(angle);
    sky.moonX = still ? 0 : across((angle + PI) % TWO_PI);
    sky.sunLift = still ? 0.8 : height;
    sky.moonLift = still ? 0.8 : -height;
    sky.sunAlpha = smooth01((height + (still ? 0 : 0.35)) / 0.3);
    sky.moonAlpha = smooth01((-height + (still ? 0 : 0.35)) / 0.3);
    sky.stars = smooth01((-height - 0.1) / 0.5);
    return sky;
}

// How strongly a high sun shines on the field, 0 to 1. Cloud takes it away before the sky is fully grey.
// For looks only: plants grow by their own light.
function highSun() {
    const cover = shownCover === null ? skyCover() : shownCover;
    return smooth01((sin(dayNightCycle) - 0.5) / 0.3) * (1 - smooth01((cover - 0.15) / 0.5));
}

// The sky overhead and at the horizon, in this season's tint and greyer under cloud
function skyTones(sky, cover) {
    const tint = seasonPalette().sky;
    const grey = mixRgb([150, 160, 172], sky.light, 0.3).map((v, i) => v * sky.light[i] / 255);
    const [top, low] = [sky.top, sky.low].map(c => mixRgb(c.map((v, i) => v * tint[i] / 255), grey, cover * 0.85));
    return { top, low };
}

// View-only: cloud cover eases to the weather's value, and cues remember what was last shown
let shownCover = null;
let shownSeason = null;
let shownPhase = null;
let seasonCardTime = 0; // Milliseconds left
let phaseCueTime = 0;
const SEASON_CARD_MS = 2800;
const PHASE_CUE_MS = 1200;

function resetSkyCues() {
    plantChange = shownMoney = null;
    moneyChange.until = 0;
    carePage = 0;
    shownDawn = null;
    air = shownCover = shownSeason = shownPhase = null;
    seasonCardTime = phaseCueTime = 0;
    barnLife = newBarnLife();
    mishapScene = meteorScene = null;
    raidCard = false;
}

// Notice season and phase changes. Held while paused; a long gap counts as one frame, so
// returning from a background tab neither skips a card nor leaves one stuck.
function updateSkyCues() {
    if (gamePaused) return;
    const dt = min(deltaTime, 100);
    seasonCardTime = max(0, seasonCardTime - dt);
    phaseCueTime = max(0, phaseCueTime - dt);

    const season = seasonIndex();
    if (shownSeason !== null && season !== shownSeason) seasonCardTime = SEASON_CARD_MS;
    shownSeason = season;
    const phase = skyPhase();
    if (shownPhase !== null && phase !== shownPhase) phaseCueTime = PHASE_CUE_MS;
    shownPhase = phase;

    if (shownCover === null) shownCover = skyCover();
    shownCover += (skyCover() - shownCover) * min(1, dt / 1000);
    updateAir(dt);
    updateFxLoad(deltaTime);
}

// Brief season title, drawn in the plant area under any messages. It takes no input.
function drawSeasonCard(r) {
    if (seasonCardTime <= 0 || gamePaused) return;
    const m = metrics();
    const season = SEASONS[seasonIndex()];
    const age = SEASON_CARD_MS - seasonCardTime;

    push();
    drawingContext.globalAlpha = reducedMotion.matches ? 1 : min(1, age / 300, seasonCardTime / 500);
    fill(...UI.raised);
    stroke(...season.grass);
    strokeWeight(2);
    rect(r.x, r.y, r.w, r.h, 8);
    noStroke();
    textFont(UI_FONT);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    fill(...UI.ink);
    fitText(`[${season.icon}] ${season.name.toUpperCase()}`, r.x + r.w / 2, r.y + r.h * 0.32, r.w - 16, min(17 * m.k, r.h * 0.42));
    textStyle(NORMAL);
    fill(...UI.soft);
    fitText(`Day ${floor(gameTime / DAY_TICKS)} • ${season.note}`, r.x + r.w / 2, r.y + r.h * 0.74, r.w - 16, min(12 * m.k, r.h * 0.32));
    pop();
}

// Phase over season, in words as well as icons. Outlined for a moment when the phase changes.
function drawSkyIndicator(r) {
    const phase = PHASES[skyState().phase];
    const season = SEASONS[seasonIndex()];
    drawHudTile(r, `Day ${floor(gameTime / DAY_TICKS)} • ${season.name}`, `[${phase.icon}] ${phase.name}`, UI.ink,
        phaseCueTime > 0 || seasonCardTime > 0 ? UI.brass : null);
}

function rgbCss(c, alpha = 1) {
    return `rgba(${round(c[0])}, ${round(c[1])}, ${round(c[2])}, ${alpha})`;
}

// Where the sun or moon is in the scene. They cross left to right on one arc, inside the part
// of the sky the plant panel leaves free, and set behind the hills.
function skyPlace(p, x, lift) {
    const g = growingLayout();
    const rise = p.horizon - p.far * 0.3;
    const peak = min(max(55, g.plantArea.y - g.field.y + 45), rise * 0.6);
    return [g.plantArea.x + g.plantArea.w / 2 + x * (g.plantArea.w / 2 - 45), rise - lift * (rise - peak)];
}

const SUNLIGHT = [255, 232, 140];

// Soft light over the scenery and plants. Labels and controls are drawn after it.
function drawSceneLight(field) {
    if (growLocation !== 'outdoor') return drawCanopyLight(field); // Grow lamps light the plants indoors
    // Cloud softens and cools the light at any hour
    const veil = mixRgb([255, 255, 255], [204, 212, 226], shownCover || 0);
    const sky = skyState();
    const light = sky.light.map((v, i) => v * veil[i] / 255);
    const ctx = drawingContext;
    const sun = highSun();
    if (sun > 0.02) { // Warm, and strongest on the field. Overlay leaves white and black alone.
        const above = field.h * 0.25; // Painted bright already
        const shine = ctx.createLinearGradient(0, field.y + above, 0, field.y + field.h);
        shine.addColorStop(0, rgbCss(SUNLIGHT, 0));
        shine.addColorStop(0.3, rgbCss(SUNLIGHT, 0.32 * sun));
        shine.addColorStop(1, rgbCss(SUNLIGHT, 0.3 * sun));
        ctx.save();
        ctx.globalCompositeOperation = 'overlay';
        ctx.fillStyle = shine;
        ctx.fillRect(field.x, field.y + above, field.w, field.h - above);
        ctx.restore();
    }
    if (min(...light) > 253) return;
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = rgbCss(light);
    if (sky.moonAlpha > 0) { // The moon and the sky close to it keep their own brightness
        const [x, y] = skyPlace(landPlan(), sky.moonX, sky.moonLift);
        const moonlit = ctx.createRadialGradient(x, field.y + y, 18, x, field.y + y, 170);
        const near = mixRgb(light, [238, 243, 255], sky.moonAlpha * (1 - (shownCover || 0) * 0.6));
        moonlit.addColorStop(0, rgbCss(near));
        moonlit.addColorStop(0.15, rgbCss(mixRgb(light, near, 0.45)));
        moonlit.addColorStop(1, rgbCss(light));
        ctx.fillStyle = moonlit;
    }
    ctx.fillRect(field.x, field.y, field.w, field.h);
    ctx.restore();
}

// === FIELD WEATHER ===
// What the outdoor scene shows of the weather: rain, falling snow, a ground dusting and fog.
// View only: levels run 0..1 and ease after the simulation's weather; none of it is saved.
let air = null; // { rain, frost, dust, fog, wind, fireflies }, or null to start at the current weather
let airTime = 0; // Seconds of visible weather. Held by pause and reduced motion, so drops hold too.
const AIR_FADE = { rain: [1.5, 1.5], frost: [1.5, 1.5], dust: [3.5, 6], fog: [1, 1.5], wind: [5, 5], fireflies: [1.5, 1] }; // Seconds [in, out]

const FOG_HUMIDITY = 65; // Weather above this is humid enough for dawn fog

// Fog gathers in the cool before a humid dawn and burns off as the sun climbs. Scenery only.
function fogLevel() {
    if (weather.current === 'frost' || !(weather.humidity > FOG_HUMIDITY) || cos(dayNightCycle) <= 0) return 0;
    const height = sin(dayNightCycle);
    return smooth01((height + 0.8) / 0.4) * (1 - smooth01((height - 0.2) / 0.5)) * map(min(weather.humidity, 95), FOG_HUMIDITY, 95, 0.6, 1);
}

function airTargets() {
    const frosty = weather.current === 'frost' ? 1 : 0;
    const rain = weather.current === 'rainy' ? constrain(weather.rainIntensity || 0.5, 0.3, 1) : 0;
    return { rain, frost: frosty, dust: air && air.frost < 0.5 ? 0 : frosty, fog: fogLevel(), wind: windTarget(), fireflies: fireflyLevel() }; // Snow falls before it settles
}

function updateAir(dt) {
    const to = airTargets();
    if (!air) air = to;
    for (let key in to) {
        const [rise, fall] = AIR_FADE[key];
        air[key] = to[key] > air[key] ? min(to[key], air[key] + dt / 1000 / rise) : max(to[key], air[key] - dt / 1000 / fall);
    }
    if (reducedMotion.matches) return;
    airTime += dt / 1000;
    windRun += air.wind * dt / 1000;
}

// Snow falls from cloud, whatever cover the day rolled
function skyCover() {
    return weather.current === 'frost' ? max(0.65, weather.cloudCover) : weather.cloudCover;
}

// === WIND ===
// One wind moves the clouds, fog, rain, snow, branches, grass and plants. air.wind runs from -1
// (to the left) to 1 (to the right). It follows the weather and season, and turns every few days.
let windRun = 0; // Wind added up over time: what drifts goes this far, times its own pace

function windTarget() {
    const { current, rainIntensity } = weather;
    const weatherly = { cloudy: 0.42, rainy: 0.5 + 0.35 * (rainIntensity || 0.5), frost: 0.5 }[current] || 0.26;
    const heading = fxNoise(51, floor(gameTime / DAY_TICKS / 3)) < 0.35 ? -1 : 1;
    return heading * min(1, weatherly + [0.06, 0, 0.14, 0.08][seasonIndex()]);
}

// A gust every eight seconds or so. It crosses the field with the wind: 0..1 at x just now.
const GUST_EVERY = 8;
function gustAt(x) {
    const wind = air ? air.wind : 0;
    const turn = floor(airTime / GUST_EVERY);
    const power = fxNoise(53, turn);
    if (reducedMotion.matches || power < 0.25) return 0;
    const reach = 90 + width * 0.12;
    const run = (airTime / GUST_EVERY - turn) * 1.6 * (width + reach * 4) - reach * 2;
    const from = wind < 0 ? width - x : x;
    return exp(-sq((from - run) / reach)) * power * min(1, abs(wind) * 1.6);
}

// How far something at x leans just now, about -1..1. pace is its own rhythm.
function windLean(x, pace, phase) {
    if (!air || reducedMotion.matches) return 0;
    const force = abs(air.wind);
    return air.wind * (0.35 + 0.7 * gustAt(x)) + (0.12 + force * 0.4) * (sin(airTime * pace + phase) * 0.7 + sin(airTime * pace * 0.48 + phase * 2) * 0.3);
}

// Sideways travel per pixel fallen
function windSlant() {
    return (air ? air.wind : 0) * (0.34 + 0.12 * gustAt(width / 2));
}

// Where something that drifts with the wind is, wrapped into 0..span
function drifted(start, pace, span) {
    return (((start + windRun * pace) % span) + span) % span;
}

// Three depths each: over the far hills, over the fields, and in front. Counts are caps: drops are worked out from the clock by index, so nothing
// is created or destroyed (every: one per this many square pixels of field), and each one's landing point is known for its splash.
const RAIN = {
    back: { cap: 90, every: 1700, len: 8, speed: 380, line: 0.8, alpha: 0.42, land: [-16, 0], splash: 0 },
    far: { cap: 170, every: 2300, len: 15, speed: 560, line: 1.1, alpha: 0.6, land: [-62, -34], splash: 0.7 },
    near: { cap: 64, every: 7000, len: 30, speed: 900, line: 1.9, alpha: 0.7, land: [-30, -4], splash: 1 }
};
const SNOW = {
    back: { cap: 80, every: 1900, size: [0.7, 1.2], speed: 22, alpha: 0.6, land: [-16, 0] },
    far: { cap: 150, every: 2700, size: [1.1, 1.9], speed: 38, alpha: 0.8, land: [-62, -34] },
    near: { cap: 56, every: 7000, size: [2.2, 3.6], speed: 62, alpha: 0.9, land: [-30, -4] }
};

// Rain and snow at one depth, kept inside the field
function drawPrecipitation(field, depth) {
    if (!air || growLocation !== 'outdoor' || (air.rain <= 0 && air.frost <= 0)) return;
    const ctx = drawingContext;
    ctx.save();
    ctx.beginPath();
    ctx.rect(field.x, field.y, field.w, field.h);
    ctx.clip();
    const seed = { far: 0, near: 500, back: 2000 }[depth];
    if (air.rain > 0) drawRain(ctx, field, RAIN[depth], seed);
    if (air.frost > 0) drawSnow(ctx, field, SNOW[depth], seed + 1000);
    ctx.restore();
}

const splashes = new Float32Array(3 * RAIN.far.cap); // x, y, age of each. Filled afresh every frame.

function drawRain(ctx, field, d, seed) {
    const slant = windSlant();
    const bottom = field.y + field.h;
    const count = ceil(min(d.cap, field.w * field.h / d.every) * (0.4 + 0.6 * air.rain) * fxShare());
    const SPLASH = 0.28; // Seconds
    let landings = 0;
    const splashing = d.splash && fxLoad.level < FX_LEVELS;
    ctx.lineCap = 'round';
    ctx.globalAlpha = min(1, air.rain / 0.3) * d.alpha;
    ctx.strokeStyle = 'rgb(222, 236, 252)';
    ctx.lineWidth = d.line;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
        // Each drop repeats a turn: its fall, then its splash
        const fall = (field.h + d.len) / (d.speed * (0.85 + fxNoise(seed + 1, i) * 0.3));
        const landed = fall / (fall + SPLASH);
        const turns = airTime / (fall + SPLASH) + fxNoise(seed + 2, i);
        const turn = floor(turns), part = turns - turn;
        const landX = field.x + fxNoise(seed + 3 + turn % 89, i) * (field.w + abs(slant) * field.h) + min(0, slant) * field.h;
        const landY = bottom + lerp(d.land[0], d.land[1], fxNoise(seed + 4 + turn % 83, i));
        if (part >= landed) {
            if (splashing && landX > field.x && landX < field.x + field.w) splashes.set([landX, landY, (part - landed) / (1 - landed)], 3 * landings++);
            continue;
        }
        const y = lerp(field.y - d.len, landY, part / landed);
        const x = landX - slant * (landY - y);
        ctx.moveTo(x - slant * d.len, y - d.len);
        ctx.lineTo(x, y);
    }
    ctx.stroke();

    if (!landings) return;
    // Splashes: a ring that opens on the ground, and two drops thrown up
    ctx.lineWidth = d.line * 0.8;
    ctx.beginPath();
    for (let n = 0; n < landings; n++) {
        const x = splashes[n * 3], y = splashes[n * 3 + 1], age = splashes[n * 3 + 2];
        const r = (2 + 5 * age) * d.splash;
        const up = 5 * sin(age * PI) * d.splash;
        ctx.moveTo(x + r, y);
        ctx.ellipse(x, y, r, r * 0.38, 0, 0, TWO_PI);
        for (let side of [-1, 1]) {
            ctx.moveTo(x + side * r * 0.7, y - up);
            ctx.lineTo(x + side * r * 0.9, y - up - 2 * d.splash);
        }
    }
    ctx.stroke();
}

function drawSnow(ctx, field, d, seed) {
    const slant = windSlant() * 1.4;
    const bottom = field.y + field.h;
    const count = ceil(min(d.cap, field.w * field.h / d.every) * fxShare());
    ctx.globalAlpha = air.frost * d.alpha;
    ctx.fillStyle = 'rgb(250, 253, 255)';
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
        const turns = airTime * d.speed * (0.8 + fxNoise(seed + 1, i) * 0.4) / (field.h + 10) + fxNoise(seed + 2, i);
        const turn = floor(turns), part = turns - turn;
        const landY = bottom + lerp(d.land[0], d.land[1], fxNoise(seed + 4 + turn % 83, i));
        const y = lerp(field.y - 5, landY, part);
        const x = field.x + fxNoise(seed + 3 + turn % 89, i) * (field.w + abs(slant) * field.h) + min(0, slant) * field.h - slant * (landY - y)
            + sin(airTime * (0.7 + fxNoise(seed + 5, i) * 0.6) + i) * 9;
        const r = lerp(d.size[0], d.size[1], fxNoise(seed + 6, i));
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, TWO_PI);
    }
    ctx.fill();
}

// One soft strip of fog that repeats sideways, painted once and drawn at several depths
const FOG_STRIP = { w: 640, h: 80 };
let fogCanvas = null;

function fogStrip() {
    if (fogCanvas) return fogCanvas;
    fogCanvas = document.createElement('canvas');
    fogCanvas.width = FOG_STRIP.w;
    fogCanvas.height = FOG_STRIP.h;
    const ctx = fogCanvas.getContext('2d');
    for (let i = 0; i < 26; i++) {
        const r = 24 + fxNoise(21, i) * 15; // Stays inside the strip, so no edge shows
        const cy = constrain(FOG_STRIP.h * (0.3 + fxNoise(22, i) * 0.4), r, FOG_STRIP.h - r);
        const wide = 3.2;
        for (let wrap of [-1, 0, 1]) {
            ctx.save();
            ctx.translate(fxNoise(23, i) * FOG_STRIP.w + wrap * FOG_STRIP.w, cy);
            ctx.scale(wide, 1);
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
            g.addColorStop(0, 'rgba(238, 243, 248, 0.34)');
            g.addColorStop(0.5, 'rgba(238, 243, 248, 0.17)');
            g.addColorStop(1, 'rgba(238, 243, 248, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.restore();
        }
    }
    return fogCanvas;
}

// Low mist that comes before sunrise and lifts with the sun
function dawnMist(sky) {
    if (cos(dayNightCycle) <= 0) return 0;
    return smooth01((sky.height + 0.5) / 0.4) * (1 - smooth01((sky.height - 0.15) / 0.45)) * (1 - (air ? air.fog : 0)); // Fog takes its place
}

// bands: [centre y, height, width scale, pace in the wind, strength]
function drawFog(bands, level = air ? air.fog : 0) {
    if (growLocation !== 'outdoor' || level <= 0) return;
    const ctx = drawingContext;
    ctx.save();
    for (let [y, h, wide, speed, strength] of fxLoad.level < 2 ? bands : bands.slice(-1)) {
        const w = FOG_STRIP.w * wide;
        ctx.globalAlpha = level * strength;
        for (let x = drifted(0, speed * 2.5, w) - w; x < width; x += w) ctx.drawImage(fogStrip(), x, y - h / 2, w, h);
    }
    ctx.restore();
}

// Everything in front of the land but behind the selected plant
function drawNearWeather(field) {
    const bottom = field.y + field.h;
    drawFog([[bottom - 34, 62, 1.3, 14, 0.75]]);
    drawPrecipitation(field, 'near');
}

// === LAND ===
// Three depths, each measured from the ground the trays stand on: far hills, trees and farm
// buildings; the fields, hedges and fence between; and the bed in front. In field coordinates.
function landPlan() {
    const g = growingLayout();
    const m = metrics();
    const slots = max(trayCount(), plants.length);
    const h = g.field.h;
    const feet = h - 44 * m.k; // Where layoutPlants stands every pot, whatever its size
    const bed = feet - max(12, 18 * m.k); // The bed's far edge, just behind the pots
    const mid = constrain(min(h * 0.21, width * 0.24), 36, 130);
    const far = constrain(min(h * 0.21, width * 0.24), 34, 140);
    const horizon = bed - mid;
    const slotW = g.plantArea.w / slots;
    return {
        h: h + 40, // The land runs on under the controls
        feet, bed, mid, far, horizon, slots, slotW, k: m.k,
        verge: bed - mid * 0.2, // Grass between the crops and the bed
        centre: g.plantArea.w / 2,
        // Buildings stand in the gaps between trays
        barnX: slotW * (slots > 2 ? 1 : 0.06), millX: slotW * (slots > 2 ? slots - 1 : 1.94)
    };
}

const landKey = p => [width, p.h, p.k, p.slots, p.slotW].join();

// Painted canvases, kept until their key changes
const landLayers = {};

function landCanvas(name, key, w, h, paint) {
    const scale = pixelDensity();
    const layer = landLayers[name] = landLayers[name] || { canvas: document.createElement('canvas'), key: '' };
    key = [key, w, h, scale].join();
    if (layer.key !== key) {
        layer.key = key;
        layer.canvas.width = ceil(w * scale); // Also clears it
        layer.canvas.height = ceil(h * scale);
        const ctx = layer.canvas.getContext('2d');
        ctx.scale(scale, scale);
        paint(ctx);
    }
    return layer.canvas;
}

// One that spans the window, from top to bottom
function drawLandLayer(name, key, top, bottom, paint, shift = 0) {
    const scale = pixelDensity();
    top = floor(top * scale) / scale; // On whole pixels, which copy faster and stay sharp
    const canvas = landCanvas(name, key, width, bottom - top, ctx => {
        ctx.translate(0, -top);
        paint(ctx);
    });
    drawingContext.drawImage(canvas, shift, top, canvas.width / scale, canvas.height / scale);
}

// The land's colours change with the season, in small steps while one gives way to the next
const LAND_STEPS = 24;
function landSeason() {
    const into = gameTime % (DAY_TICKS * SEASON_DAYS);
    const blending = gameTime >= DAY_TICKS * SEASON_DAYS && into < DAY_TICKS / 2;
    return [seasonIndex(), blending ? floor(into / (DAY_TICKS / 2) * LAND_STEPS) : LAND_STEPS].join();
}

// The same land under the dusting that frost leaves
function dustedPalette() {
    const land = seasonPalette();
    const winter = SEASONS[3];
    const dusted = { ...land, snow: max(land.snow, 0.75), tree: mixRgb(land.tree || [190, 200, 212], [240, 246, 252], 0.45) };
    for (let key of ['farHill', 'nearHill', 'grass']) dusted[key] = mixRgb(land[key], winter[key], 0.62);
    return dusted;
}

function discs(ctx, spots) {
    ctx.beginPath();
    for (let [x, y, r, squash = 1] of spots) {
        ctx.moveTo(x + r, y);
        ctx.ellipse(x, y, r, r * squash, 0, 0, TWO_PI);
    }
    ctx.fill();
}

// Hills, back to front: height above the horizon as a share of the far depth
const HILLS = [x => 0.72 + 0.24 * sin(x * 0.0062 + 0.6), x => 0.46 + 0.22 * sin(x * 0.0085 + 3.4), x => 0.22 + 0.12 * sin(x * 0.011 + 1.2)];

function hillPath(ctx, p, hill, closed = true) {
    const stretch = 90 / p.far + 0.25; // Broader where the land is drawn larger
    ctx.beginPath();
    for (let x = 0; x <= width + 12; x += 12) ctx.lineTo(x, p.horizon - p.far * HILLS[hill](x * stretch));
    if (!closed) return;
    ctx.lineTo(width + 12, p.horizon + 2);
    ctx.lineTo(0, p.horizon + 2);
}

const hillTop = (p, hill, x) => p.horizon - p.far * HILLS[hill](x * (90 / p.far + 0.25));

// Groups of trees along the foot of the hills: [x, y, radius, squash]
function treeLine(p) {
    const trees = [];
    const step = p.far * 0.13;
    for (let i = 0; i * step < width + step; i++) {
        const x = i * step;
        const wood = 0.55 + 0.45 * sin(x * 0.7 / p.far + 2) + fxNoise(41, i) * 0.3; // Thick, then thin
        const r = p.far * (0.07 + 0.07 * max(0, wood));
        trees.push([x + (fxNoise(42, i) - 0.5) * step * 0.6, hillTop(p, 2, x) - r * 0.35, r, 1.25]);
    }
    return trees;
}

// One hedge along the far side of the field, and two shorter ones that part it
function hedges(p) {
    const row = (from, to, y, r, seed) => {
        const spots = [];
        for (let i = 0; from + i * r * 1.1 < to; i++) spots.push([from + i * r * 1.1, y - r * (0.5 + fxNoise(seed, i) * 0.25), r * (0.85 + fxNoise(seed + 1, i) * 0.4), 0.85]);
        return spots;
    };
    const y = p.horizon + p.mid * 0.3;
    return [row(0, width + 20, p.horizon + p.mid * 0.05, p.mid * 0.085, 43),
        row(0, p.slotW * 0.75, y, p.mid * 0.12, 45), row(p.centre * 2 - p.slotW * 0.7, width + 20, y, p.mid * 0.12, 47)];
}

function fence(p) {
    const gap = max(34, p.mid * 0.85);
    const posts = [];
    for (let x = gap * 0.4; x < width; x += gap) posts.push(x);
    return { posts, foot: p.verge + p.mid * 0.09, tall: p.mid * 0.46, w: max(3, p.mid * 0.055), rail: max(2, p.mid * 0.035) };
}

function barnPath(ctx, p) {
    const s = p.far * 0.3, x = p.barnX, y = p.horizon + 1;
    ctx.beginPath();
    [[-1, 0], [-1, -0.95], [-0.66, -1.5], [0, -1.85], [0.66, -1.5], [1, -0.95], [1, 0]].forEach(([dx, dy]) => ctx.lineTo(x + dx * s * 0.8, y + dy * s));
    ctx.closePath();
}

// Tower and cap; the sails are strokes
function millPath(ctx, p) {
    const s = p.far * 0.3, x = p.millX, y = hillTop(p, 1, x) + s * 0.5;
    ctx.beginPath();
    [[-0.42, 0], [-0.24, -1.9], [-0.27, -1.95], [0, -2.35], [0.27, -1.95], [0.24, -1.9], [0.42, 0]].forEach(([dx, dy]) => ctx.lineTo(x + dx * s, y + dy * s));
    ctx.closePath();
    return { x, y: y - s * 1.95, s };
}

function paintFarLand(ctx, p, land) {
    const pale = [206, 222, 236];
    [mixRgb(land.farHill, pale, 0.5), mixRgb(land.farHill, pale, 0.2), mixRgb(land.nearHill, pale, 0.04)].forEach((c, hill) => {
        if (hill === 2) paintMill(ctx, p, land); // On the middle hill, its foot behind the near one
        ctx.fillStyle = rgbCss(c);
        hillPath(ctx, p, hill);
        ctx.fill();
    });

    // Trees in two shades: every third in the season's colour
    const bare = [140, 144, 156];
    const green = mixRgb(land.farHill, land.nearHill, 0.5).map(v => v * 0.72);
    const leaves = [mixRgb(green, land.tree || bare, 0.3), mixRgb(land.tree || bare, land.farHill, 0.2).map(v => v * 0.92)];
    const trees = treeLine(p);
    leaves.forEach((leaf, k) => {
        ctx.fillStyle = rgbCss(mixRgb(bare.map(v => v * (k ? 0.9 : 0.75)), leaf, land.treeAlpha));
        discs(ctx, trees.filter((_, i) => i % 3 === 0 === (k === 1)));
    });

    // Barn: plain shapes that hold up at any size
    const s = p.far * 0.3, y = p.horizon + 1;
    ctx.fillStyle = rgbCss(mixRgb([150, 62, 48], land.farHill, 0.15));
    barnPath(ctx, p);
    ctx.fill();
    ctx.strokeStyle = land.snow > 0.5 ? 'rgb(240, 246, 252)' : 'rgb(84, 52, 50)';
    ctx.lineWidth = max(1.6, s * 0.16);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    [[-0.92, -0.95], [-0.56, -1.5], [0, -1.85], [0.56, -1.5], [0.92, -0.95]].forEach(([dx, dy]) => ctx.lineTo(p.barnX + dx * s, y + dy * s));
    ctx.stroke();
    ctx.fillStyle = 'rgb(236, 214, 184)';
    ctx.fillRect(p.barnX - s * 0.3, y - s * 0.78, s * 0.6, s * 0.78);
    ctx.fillRect(p.barnX - s * 0.13, y - s * 1.38, s * 0.26, s * 0.26);
    ctx.fillStyle = 'rgb(98, 48, 40)';
    ctx.fillRect(p.barnX - s * 0.22, y - s * 0.7, s * 0.44, s * 0.7);
}

function paintMill(ctx, p, land) {
    ctx.fillStyle = rgbCss(mixRgb([232, 222, 204], land.farHill, 0.15));
    const hub = millPath(ctx, p);
    ctx.fill();
    ctx.strokeStyle = 'rgb(96, 76, 70)';
    ctx.fillStyle = 'rgba(250, 244, 230, 0.85)';
    for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.translate(hub.x, hub.y);
        ctx.rotate(0.45 + i * HALF_PI);
        ctx.fillRect(hub.s * 0.3, 0, hub.s * 0.95, hub.s * 0.24);
        ctx.lineWidth = max(1, hub.s * 0.07);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(hub.s * 1.25, 0);
        ctx.stroke();
        ctx.restore();
    }
}

// bend: how far the wind pushes the tips over, about -1..1
function grassBlades(ctx, x, y, tall, count, seed, bend = 0) {
    for (let i = 0; i < count; i++) {
        const at = x + (i - (count - 1) / 2) * tall * 0.16;
        const up = tall * (0.65 + fxNoise(seed + 1, i) * 0.4);
        const lean = (i - (count - 1) / 2) * tall * 0.13 + (fxNoise(seed, i) - 0.5) * tall * 0.3 + bend * up * 0.55;
        const top = y - up * (1 - 0.16 * bend * bend);
        ctx.moveTo(at, y);
        ctx.quadraticCurveTo(at + lean * 0.2, y - up * 0.6, at + lean, top);
    }
}

// Grass along the bed: short at the edge, and a few taller tufts between the trays and at the
// ends. shades picks from GRASS_SHADES; the lightest moves, so it is drawn each frame.
const GRASS_SHADES = [0.7, 0.92, 1.16];
function paintGrass(ctx, p, land, shades, tufted, bend = () => 0) {
    const tall = 1 - land.snow * 0.35;
    const tufts = [];
    if (tufted) {
        for (let i = 0; i <= p.slots; i++) tufts.push([p.slotW * i, i % p.slots ? 0.7 : 1.15, i]);
        for (let x = p.slotW * (p.slots + 1), i = 20; x < width + p.slotW; x += p.slotW, i++) tufts.push([x, 0.9, i]);
    }
    ctx.lineCap = 'round';
    GRASS_SHADES.forEach((by, n) => {
        ctx.strokeStyle = rgbCss(land.grass.map(v => min(255, v * by)));
        if (shades.includes(n)) {
            ctx.lineWidth = 1.5 * p.k;
            ctx.beginPath();
            for (let i = n; i * 9 < width; i += 3) grassBlades(ctx, i * 9, bedEdge(p, i * 9) + 2, (6 + fxNoise(8, i) * 4) * p.k * tall, 2, i, bend(i * 9, i));
            ctx.stroke();
        }
        if (!tufts.length) return;
        ctx.lineWidth = 2.1 * p.k;
        ctx.beginPath();
        for (let [x, size, i] of tufts) grassBlades(ctx, x + (n - 1) * 5 * p.k, bedEdge(p, x) + 5 * p.k, 22 * p.k * size * tall, 5 - n, 60 + i * 3 + n, bend(x, i + n * 0.4));
        ctx.stroke();
    });
}

// The bed's edge wanders a little, but never as far as the pots
const bedEdge = (p, x) => p.bed + (sin(x * 0.05) + sin(x * 0.021 + 2)) * 1.6 * p.k;

const hedgeColour = land => mixRgb(land.snow > 0.5 ? [150, 164, 172] : land.farHill, land.grass, 0.25);
const hedgeTops = p => hedges(p).map(spots => spots.map(([x, y, r, q]) => [x, y - r * 0.12, r * 0.8, q]));

// The hedges' tops, over the darker body that stays in the near land
function paintHedgeTops(ctx, p, land) {
    ctx.fillStyle = rgbCss(hedgeColour(land).map(v => min(255, v * (land.snow > 0.5 ? 1.25 : 0.8))));
    hedgeTops(p).forEach(spots => discs(ctx, spots));
}

// Single trees in the fields, in the gaps the farm buildings leave: [x, foot, height]
function fieldTrees(p) {
    const foot = p.horizon + p.mid * 0.36;
    const trees = [[p.centre * 2 + (width - p.centre * 2) * 0.62, foot, p.mid * 0.95]];
    for (let i = 2; i < p.slots - 1; i++) trees.push([p.slotW * i, foot - p.mid * 0.06 * (i % 2), p.mid * (i % 2 ? 0.7 : 0.88)]);
    return trees.filter(([x]) => x < width);
}

// One tree of height 1 with its foot at (0.6, 1.1). rgb: the colour of light on one side instead.
const TREE_CROWN = [[0, -0.74, 0.24], [-0.2, -0.6, 0.19], [0.2, -0.58, 0.2], [-0.07, -0.52, 0.2], [0.1, -0.88, 0.14]];
function paintFieldTree(ctx, tall, land, light) {
    ctx.scale(tall, tall);
    ctx.translate(0.6, 1.1);
    ctx.lineCap = 'round';
    const bare = 1 - land.treeAlpha;
    const branches = () => {
        for (let [x1, y1, x2, y2, w] of [[0, 0, 0, -0.6, 0.06], [0, -0.3, -0.24, -0.66, 0.032], [0, -0.38, 0.24, -0.7, 0.032], [0, -0.55, -0.08, -0.92, 0.026], [0, -0.5, 0.12, -0.96, 0.026], [-0.12, -0.48, -0.32, -0.56, 0.02], [0.12, -0.54, 0.33, -0.58, 0.02]]) {
            ctx.lineWidth = w;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.quadraticCurveTo((x1 + x2) / 2 + (x2 - x1) * 0.2, (y1 + y2) / 2, x2, y2);
            ctx.stroke();
        }
    };
    if (light) {
        const { side, rgb } = EDGE_LIGHT[light];
        ctx.strokeStyle = rgbCss(rgb, side ? 0.8 : 0.45);
        if (bare > 0.5) {
            ctx.globalAlpha = 0.45;
            ctx.translate(side * 0.012, 0);
            branches();
            return;
        }
        for (let [x, y, r] of TREE_CROWN) {
            ctx.globalCompositeOperation = 'destination-out';
            discs(ctx, [[x, y, r]]);
            ctx.globalCompositeOperation = 'source-over';
            ctx.lineWidth = 0.028;
            ctx.beginPath();
            ctx.arc(x, y, r - 0.014, ...(side ? [PI * (side < 0 ? 0.98 : 1.45), PI * (side < 0 ? 1.55 : 2.02)] : litArc(0)));
            ctx.stroke();
        }
        return;
    }
    ctx.strokeStyle = land.snow > 0.5 ? 'rgb(118, 106, 104)' : 'rgb(98, 72, 52)';
    branches();
    if (land.treeAlpha > 0) {
        const leaf = mixRgb(land.tree || land.nearHill, land.nearHill, 0.25);
        ctx.fillStyle = rgbCss(leaf.map(v => v * 0.74), land.treeAlpha);
        discs(ctx, TREE_CROWN);
        ctx.fillStyle = rgbCss(leaf.map(v => v * 0.92), land.treeAlpha);
        discs(ctx, TREE_CROWN.map(([x, y, r]) => [x - r * 0.12, y - r * 0.18, r * 0.72]));
    }
}

// The field trees lean from the foot, each to its own rhythm
function drawFieldTrees(p, season, kind, strength) {
    const ctx = drawingContext;
    const scale = pixelDensity();
    fieldTrees(p).forEach(([x, foot, tall], i) => {
        const copy = (name, key, land, light, alpha) => {
            const art = landCanvas(name + i, key, tall * 1.2, tall * 1.15, c => paintFieldTree(c, tall, land(), light));
            ctx.globalAlpha = alpha;
            ctx.drawImage(art, -tall * 0.6, -tall * 1.1, art.width / scale, art.height / scale);
        };
        ctx.save();
        ctx.translate(x, foot);
        ctx.transform(1, 0, -windLean(x, 0.9, i * 2.1) * 0.075, 1, 0, 0);
        copy('tree', season, seasonPalette, null, 1);
        if (air && air.dust > 0) copy('treeDust', season, dustedPalette, null, air.dust);
        if (strength > 0.01) copy('treeLight', [season, kind].join(), seasonPalette, kind, strength);
        ctx.restore();
    });
}

// calm: 0 leaves out the grass that moves, 1 only the tall tufts, 2 nothing
function paintNearLand(ctx, p, land, calm) {
    const shade = (c, by) => rgbCss(c.map(v => min(255, v * by)));
    const soil = mixRgb(land.soil, [225, 232, 240], land.snow * 0.06).map(v => v * 0.84); // Darker than the pots
    const crop = mixRgb(mixRgb(land.grass, land.nearHill, 0.55), [214, 214, 170], 0.14); // Quieter than the plants in front

    // Cultivated rows, drawing together with distance
    const ground = ctx.createLinearGradient(0, p.horizon, 0, p.verge);
    ground.addColorStop(0, rgbCss(mixRgb(soil, crop, 0.55)));
    ground.addColorStop(1, rgbCss(mixRgb(soil, [190, 146, 100], 0.4)));
    ctx.fillStyle = ground;
    ctx.fillRect(0, p.horizon, width, p.bed - p.horizon + 4);
    const gap = p.mid * 0.62, near = 0.34;
    const rowX = (i, t) => p.centre + (i + 0.5) * gap * (near + (1 - near) * t);
    const rowY = t => p.horizon + (p.verge - p.horizon) * t;
    const rows = ceil(width / (gap * near));
    for (let part of [0, 1]) {
        ctx.fillStyle = part ? shade(crop, 1.06) : shade(crop, 0.8);
        ctx.beginPath();
        for (let i = -rows; i <= rows; i++) {
            const lift = part ? 0 : gap * 0.05;
            const w = t => gap * (near + (1 - near) * t) * (part ? 0.2 : 0.27);
            if (rowX(i, 0) < -gap || rowX(i, 0) > width + gap) continue;
            ctx.moveTo(rowX(i, 0) - w(0), rowY(0) + lift);
            // Scalloped sides: one plant after another
            for (let side of [-1, 1]) {
                for (let n = 0; n <= 14; n++) {
                    const t = pow((side < 0 ? n : 14 - n) / 14, 1.5);
                    ctx.lineTo(rowX(i, t) + side * w(t) * (n % 2 ? 1.12 : 0.74), rowY(t) + lift);
                }
            }
            ctx.closePath();
        }
        ctx.fill();
    }

    const hedge = hedgeColour(land);
    hedges(p).forEach(spots => {
        ctx.fillStyle = shade(hedge, 0.56);
        discs(ctx, spots.map(([x, y, r, q]) => [x, y + r * 0.3, r, q]));
    });

    // Grass verge
    ctx.fillStyle = rgbCss(land.grass);
    ctx.beginPath();
    ctx.moveTo(0, p.bed);
    for (let x = 0; x <= width + 10; x += 10) ctx.lineTo(x, p.verge - sin(x * 0.03) * p.mid * 0.02);
    for (let x = width + 10; x >= -10; x -= 10) ctx.lineTo(x, bedEdge(p, x));
    ctx.fill();

    // Fence
    const f = fence(p);
    const wood = [190, 148, 106];
    ctx.fillStyle = shade(wood, 0.78);
    for (let up of [0.46, 0.86]) ctx.fillRect(0, f.foot - f.tall * up, width, f.rail);
    ctx.fillStyle = rgbCss(wood);
    for (let x of f.posts) ctx.fillRect(x - f.w / 2, f.foot - f.tall, f.w, f.tall);
    if (land.snow > 0) {
        ctx.fillStyle = `rgba(245, 250, 255, ${land.snow})`;
        for (let up of [0.46, 0.86]) ctx.fillRect(0, f.foot - f.tall * up - 1, width, f.rail * 0.6);
        for (let x of f.posts) ctx.fillRect(x - f.w * 0.65, f.foot - f.tall - 2, f.w * 1.3, 3);
    }

    // The bed: a crumbled lip catching the light, then dark soil the labels read well on
    const edge = (drop, colour) => {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.moveTo(-10, p.h);
        for (let x = -10; x <= width + 10; x += 10) ctx.lineTo(x, bedEdge(p, x) + drop);
        ctx.lineTo(width + 10, p.h);
        ctx.fill();
    };
    edge(0, shade(soil, 0.5));
    edge(2 * p.k, shade(mixRgb(soil, [214, 160, 104], 0.3), 1.12));
    edge(5.5 * p.k, rgbCss(soil));
    const depth = ctx.createLinearGradient(0, p.bed, 0, p.h - 40);
    depth.addColorStop(0, rgbCss(soil.map(v => v * 0.6), 0));
    depth.addColorStop(1, rgbCss(soil.map(v => v * 0.6), 0.75));
    edge(5.5 * p.k, depth);
    const clods = by => {
        const spots = [];
        for (let i = by; i < width / 12; i += 2) {
            const t = fxNoise(6, i);
            spots.push([fxNoise(5, i) * width, p.bed + (9 + t * 58) * p.k, (1.5 + t * 3.5) * p.k * (0.6 + fxNoise(7, i) * 0.6), 0.42]);
        }
        return spots;
    };
    ctx.fillStyle = land.snow > 0.5 ? 'rgba(240, 246, 252, 0.3)' : shade(soil, 1.22);
    discs(ctx, clods(0));
    ctx.fillStyle = shade(soil, 0.66);
    discs(ctx, clods(1));

    paintGrass(ctx, p, land, calm ? [0, 1, 2] : [0, 1], calm > 1);

    // Blossom, fallen leaves or snow clumps in the grass
    land.litter.forEach((c, n) => {
        ctx.fillStyle = rgbCss(c);
        const spots = [];
        for (let i = n; i < width / 26; i += 3) spots.push([fxNoise(10, i) * width, lerp(p.verge + 3, p.bed - 1, fxNoise(11, i)), 2.1 * p.k, 0.8]);
        discs(ctx, spots);
    });
}

// Light along the edges that face the sun or moon, and the shadows the fence throws.
// side: -1 lit from the left, 1 from the right, 0 from above.
const EDGE_LIGHT = {
    dawn: { side: -1, rgb: [255, 206, 140], reach: 1.5 },
    dusk: { side: 1, rgb: [255, 168, 92], reach: 3 },
    moon: { side: -1, rgb: [206, 224, 255], reach: 1.2 },
    noon: { side: 0, rgb: [255, 240, 160], reach: 0.3 }
};
const litArc = side => side < 0 ? [PI * 1.02, PI * 1.55] : side > 0 ? [PI * 1.45, PI * 1.98] : [PI * 1.16, PI * 1.84]; // Of a round crown

function paintEdgeLight(ctx, p, kind, bare) {
    const { side, rgb, reach } = EDGE_LIGHT[kind];
    const lit = rgbCss(rgb, side ? 0.85 : 0.5);
    // What stands in front takes away the light on what is behind it
    const hide = paint => {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = '#000';
        paint();
        ctx.globalCompositeOperation = 'source-over';
    };
    const crowns = (spots, line) => {
        for (let [x, y, r, q] of spots) {
            hide(() => discs(ctx, [[x, y, r, q]]));
            ctx.lineWidth = line;
            ctx.beginPath();
            ctx.ellipse(x, y, max(1, r - line / 2), max(1, r * q - line / 2), 0, ...litArc(side));
            ctx.stroke();
        }
    };
    ctx.strokeStyle = lit;
    for (let hill of [0, 1, 2]) {
        if (hill === 2) {
            hide(() => { millPath(ctx, p); ctx.fill(); });
            const { x, y, s } = millPath(ctx, p);
            ctx.lineWidth = max(1.2, s * 0.1);
            ctx.beginPath();
            ctx.moveTo(x + side * s * 0.36, y + s * 1.9);
            ctx.lineTo(x + side * s * 0.22, y);
            if (side) ctx.stroke();
        }
        hide(() => { hillPath(ctx, p, hill); ctx.fill(); });
        ctx.lineWidth = 1.4;
        ctx.globalAlpha = side ? 0.6 : 0.3;
        hillPath(ctx, p, hill, false);
        ctx.stroke();
        ctx.globalAlpha = 1;
    }
    ctx.globalAlpha = bare || kind === 'moon' || !side ? 0.4 : 0.7;
    const trees = treeLine(p);
    crowns(trees.filter((_, i) => i % 3), 1.2); // Painted in this order
    crowns(trees.filter((_, i) => i % 3 === 0), 1.2);
    ctx.globalAlpha = 1;
    hide(() => { barnPath(ctx, p); ctx.fill(); });
    const s = p.far * 0.3;
    ctx.lineWidth = max(1.4, s * 0.13);
    ctx.beginPath();
    (side ? [[0.8, 0], [0.8, -0.95], [0.53, -1.5], [0, -1.85]].map(([dx, dy]) => [side * dx, dy])
        : [[-0.8, -0.95], [-0.53, -1.5], [0, -1.85], [0.53, -1.5], [0.8, -0.95]]) // The roof
        .forEach(([dx, dy]) => ctx.lineTo(p.barnX + dx * s, p.horizon + dy * s));
    ctx.stroke();
    hedgeTops(p).forEach(spots => hide(() => discs(ctx, spots)));

    // Shadows fall toward the viewer and away from the light
    const f = fence(p);
    const wood = f.w * 0.55;
    ctx.fillStyle = kind === 'moon' ? 'rgba(8, 14, 40, 0.3)' : 'rgba(40, 14, 34, 0.34)';
    ctx.beginPath();
    for (let x of f.posts) {
        const dx = -side * f.tall * reach, dy = f.tall * (0.2 + reach * 0.12);
        ctx.moveTo(x - wood, f.foot);
        ctx.lineTo(x + wood, f.foot);
        ctx.lineTo(x + wood + dx, f.foot + dy);
        ctx.lineTo(x - wood + dx, f.foot + dy);
        ctx.closePath();
    }
    ctx.fill();
    ctx.fillStyle = lit;
    for (let up of [0.46, 0.86]) ctx.fillRect(0, f.foot - f.tall * up, width, max(1, f.rail * 0.4));
    if (side) for (let x of f.posts) ctx.fillRect(x + side * f.w / 2 - (side > 0 ? f.w * 0.35 : 0), f.foot - f.tall, f.w * 0.35, f.tall);

    // The lip of the bed
    ctx.strokeStyle = rgbCss(rgb, 0.5);
    ctx.lineWidth = 1.5 * p.k;
    ctx.beginPath();
    for (let x = 0; x <= width + 10; x += 10) ctx.lineTo(x, bedEdge(p, x) + 3 * p.k);
    ctx.stroke();
}

function paintHedgeLight(ctx, p, kind) {
    const { side, rgb } = EDGE_LIGHT[kind];
    ctx.strokeStyle = rgbCss(rgb, 0.36);
    ctx.lineWidth = 1.3;
    for (let spots of hedgeTops(p)) for (let [x, y, r, q] of spots) {
        ctx.globalCompositeOperation = 'destination-out';
        discs(ctx, [[x, y, r, q]]);
        ctx.globalCompositeOperation = 'source-over';
        ctx.beginPath();
        ctx.ellipse(x, y, max(1, r - 0.7), max(1, r * q - 0.7), 0, ...litArc(side));
        ctx.stroke();
    }
}

// Which edge light shows at this moment, and how strongly. They change over while both are out.
function edgeLight(sky) {
    const h = sky.height;
    const clear = 1 - (shownCover || 0) * 0.75;
    if (h > 0.62) return ['noon', smooth01((h - 0.62) / 0.2) * highSun()];
    if (h < -0.28) return ['moon', smooth01((-h - 0.28) / 0.35) * clear];
    return [cos(dayNightCycle) > 0 ? 'dawn' : 'dusk', smooth01((h + 0.28) / 0.25) * (1 - smooth01((h - 0.15) / 0.5)) * clear];
}

// Each pot's shadow on the bed: short, dark and clear at midday, long when the sun or moon is low
function drawPlantShadows(g, plants) {
    const sky = skyState();
    const sun = sky.height > 0;
    const up = abs(sky.height);
    const strength = smooth01(up / 0.12) * (sun ? 0.42 : 0.3) * (1 - (shownCover || 0) * 0.7);
    if (strength <= 0) return;
    const away = -(sun ? sky.sunX : sky.moonX);
    const long = 1 + (1 - smooth01(up / 0.8)) * (sun && away < 0 ? 4 : 2.6);
    const ctx = drawingContext;
    ctx.save();
    ctx.beginPath();
    ctx.rect(g.field.x, g.field.y, g.field.w, g.field.h);
    ctx.clip();
    ctx.fillStyle = sun ? `rgba(30, 12, 22, ${strength})` : `rgba(4, 8, 30, ${strength})`;
    for (let plant of plants) {
        const size = plant.viewScale;
        const r = min(plant.width, 14 + plant.width * 0.4) * size;
        const y = plant.y + 23 * size;
        const dx = away * r * long, dy = 5 * size + r * 0.1 * long;
        ctx.beginPath();
        ctx.moveTo(plant.x - r, y);
        ctx.quadraticCurveTo(plant.x - r + dx * 0.6, y + dy * 1.6, plant.x + dx, y + dy * 1.6);
        ctx.quadraticCurveTo(plant.x + r + dx * 0.9, y + dy * 1.2, plant.x + r, y);
        ctx.closePath();
        ctx.fill();
    }
    const noon = highSun();
    if (noon > 0.02) for (let [colour, across, deep] of [[`rgba(26, 12, 20, ${0.34 * noon})`, 0, 7], [`rgba(18, 8, 14, ${0.5 * noon})`, 1, 4]]) {
        ctx.fillStyle = colour;
        ctx.beginPath(); // The leaves' shade on the bed, then the pot's own about its foot
        for (let plant of plants) {
            const size = plant.viewScale;
            const pot = min(plant.width, 14 + plant.width * 0.4);
            const r = (across ? pot * 1.02 : max(pot * 1.25, plant.halfWidth() * 0.82)) * size;
            const x = plant.x + away * r * 0.18, y = plant.y + 23 * size;
            ctx.moveTo(x + r, y);
            ctx.ellipse(x, y, r, deep * size, 0, 0, TWO_PI);
        }
        ctx.fill();
    }
    ctx.restore();
}

// === SMALL LIFE ===
// A flock crosses the sky at most dawns. Its place comes from the sun's, so it waits while the game does.
function drawBirds(p, sky) {
    if (!air || reducedMotion.matches || fxLoad.level >= FX_LEVELS) return;
    const lap = floor(dayNightCycle / TWO_PI + 0.5);
    const along = (dayNightCycle - lap * TWO_PI + 0.3) / 1.3; // 0..1, about five seconds
    if (along <= 0 || along >= 1 || fxNoise(52, lap) < 0.25) return;
    const level = smooth01(along / 0.2) * smooth01((1 - along) / 0.25) * (1 - min(1, air.rain / 0.3)) * (1 - air.frost) * (1 - air.fog * 0.6);
    if (level <= 0) return;
    const ctx = drawingContext;
    const dir = air.wind < 0 ? -1 : 1;
    const size = constrain(p.horizon / 45, 3, 7);
    const room = p.centre * 2;
    const x = room / 2 + dir * room * (along * 0.5 - 0.3);
    const y = growingLayout().plantArea.y - growingLayout().field.y + max(size * 3, (p.horizon - p.far) * (0.42 + fxNoise(54, lap) * 0.25) * (room < width ? 1 : 0.2)) - along * size * 2;
    ctx.globalAlpha = level * 0.75;
    ctx.strokeStyle = rgbCss(mixRgb([52, 48, 74], sky.low, 0.15));
    ctx.lineWidth = max(1, size * 0.24);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
        const back = ceil(i / 2), side = i % 2 ? 1 : -1;
        const bx = x - dir * (back * size * 2.6 + fxNoise(55, i) * size), by = y + side * back * size * 1.1 + fxNoise(56, i) * size;
        const wing = size * (0.25 + 0.5 * sin(airTime * 8 + i * 1.3));
        ctx.moveTo(bx - size, by - wing);
        ctx.quadraticCurveTo(bx - size * 0.4, by - wing * 0.4 - size * 0.15, bx, by);
        ctx.quadraticCurveTo(bx + size * 0.4, by - wing * 0.4 - size * 0.15, bx + size, by - wing);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
}

// Fireflies come out on clear evenings, most of all in summer and never in winter
function fireflyLevel() {
    if (weather.current !== 'clear' || weather.cloudCover >= 0.5) return 0;
    const height = sin(dayNightCycle);
    const hour = cos(dayNightCycle) <= 0 ? smooth01((0.15 - height) / 0.35) : smooth01((-height - 0.55) / 0.3);
    return hour * [0.7, 1, 0.4, 0][seasonIndex()];
}

function paintGlow(ctx) {
    const g = ctx.createRadialGradient(12, 12, 0, 12, 12, 12);
    g.addColorStop(0, 'rgba(255, 255, 214, 1)');
    g.addColorStop(0.16, 'rgba(238, 255, 130, 0.95)');
    g.addColorStop(0.4, 'rgba(206, 240, 80, 0.28)');
    g.addColorStop(1, 'rgba(190, 230, 70, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 24, 24);
}

// Behind the plants, in the gaps between them
function drawFireflies(p) {
    if (!air || air.fireflies <= 0 || fxLoad.level >= FX_LEVELS) return;
    const ctx = drawingContext;
    const glow = landCanvas('glow', '', 24, 24, paintGlow);
    const still = reducedMotion.matches;
    const count = ceil(13 * air.fireflies * fxShare());
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < count; i++) {
        const n = k => fxNoise(57 + k, i);
        const shine = still ? 0.7 : smooth01(sin(airTime * (0.8 + n(0) * 0.7) + i * 2.4) * 1.3 + 0.2);
        if (shine <= 0) continue;
        const x = constrain(p.slotW * (i % (p.slots + 1) + (n(1) - 0.5) * 0.4) + sin(airTime * 0.5 + i) * p.slotW * 0.08, 12, p.centre * 2 - 12);
        const y = lerp(p.horizon - p.far * 0.15, p.bed - 6, n(2)) + sin(airTime * 0.8 + i * 3) * 6;
        const size = (17 + n(3) * 9) * p.k;
        ctx.globalAlpha = shine * min(1, air.fireflies * 1.4);
        ctx.drawImage(glow, x - size / 2, y - size / 2, size, size);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
}

// Everything is placed by fixed noise, so nothing flickers. Only the sky, clouds, haze and weather
// are drawn anew each frame.
function drawOutdoorScene() {
    const p = landPlan();
    const ctx = drawingContext;
    const sky = skyState();
    const cover = shownCover === null ? skyCover() : shownCover;
    const drift = reducedMotion.matches ? 0 : gameTime;
    const horizon = p.horizon;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, p.h); // Clouds stay out of the top bar
    ctx.clip();

    const sun = highSun();
    const tones = skyTones(sky, cover);
    const top = mixRgb(tones.top, [48, 152, 244], 0.7 * sun), low = mixRgb(tones.low, [212, 240, 255], 0.75 * sun);
    const gradient = ctx.createLinearGradient(0, 0, 0, horizon);
    for (let t of [0, 0.25, 0.5, 0.75, 1]) gradient.addColorStop(t, rgbCss(mixRgb(top, low, t * t)));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, horizon + 1);

    const disc = (x, y, r) => {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TWO_PI);
        ctx.fill();
    };

    if (sky.stars > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.85 * sky.stars * (1 - cover * 0.7)})`;
        ctx.beginPath();
        for (let i = 0; i < 50; i++) ctx.rect((i * 57.3) % width, (i * 37.9) % horizon, 1.8, 1.8);
        ctx.fill();
    }

    // Sun and moon, veiled by cloud
    const veil = 1 - cover * 0.6;
    const size = constrain(horizon / 220, 0.6, 1); // Of the sun, moon and clouds, so a low sky keeps its room
    const glow = (x, y, r, c, alpha) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        for (let t of [0, 0.35, 1]) g.addColorStop(t, rgbCss(c, alpha * pow(1 - t, 2)));
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
    };
    if (sky.moonAlpha > 0) {
        const [x, y] = skyPlace(p, sky.moonX, sky.moonLift);
        ctx.globalAlpha = sky.moonAlpha * veil;
        glow(x, y, max(180, width * 0.3), [150, 180, 255], 0.5);
        ctx.fillStyle = 'rgba(200, 212, 255, 0.16)';
        disc(x, y, 38 * size);
        ctx.fillStyle = '#e6e8f6';
        disc(x, y, 22 * size);
        ctx.fillStyle = 'rgba(176, 180, 206, 0.7)';
        disc(x - 8 * size, y - 5 * size, 6 * size);
        disc(x + 6 * size, y + 3 * size, 4 * size);
        disc(x - 3 * size, y + 10 * size, 3 * size);
    }
    if (sky.sunAlpha > 0) {
        const [x, y] = skyPlace(p, sky.sunX, sky.sunLift);
        const high = smooth01(sky.height / 0.6);
        const warm = mixRgb([255, 140, 70], [255, 248, 190], high);
        ctx.globalAlpha = sky.sunAlpha * veil;
        glow(x, y, max(200, width * 0.35), mixRgb(warm, [255, 253, 226], sun), 0.75 - 0.4 * high + 0.3 * sun);
        ctx.fillStyle = rgbCss(warm, 0.22);
        disc(x, y, 52 * size);
        ctx.fillStyle = rgbCss(warm, 0.4);
        disc(x, y, 40 * size);
        ctx.fillStyle = rgbCss(mixRgb(warm, [255, 255, 235], 0.5));
        disc(x, y, 28 * size);
        ctx.globalAlpha *= 1 - smooth01(cover / 0.6); // No rays through cloud
        ctx.strokeStyle = rgbCss(warm, 0.5);
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 12; i++) {
            const a = i / 12 * TWO_PI + drift * 0.01;
            ctx.moveTo(x + cos(a) * 35 * size, y + sin(a) * 35 * size);
            ctx.lineTo(x + cos(a) * 50 * size, y + sin(a) * 50 * size);
        }
        ctx.stroke();
    }

    // A low bank of cloud far off, slower than the clouds overhead
    if (fxLoad.level < FX_LEVELS) {
        ctx.fillStyle = rgbCss(mixRgb(mixRgb(low, [255, 255, 255], 0.45), [168, 177, 190], cover * 0.7), 0.22 + cover * 0.2);
        ctx.beginPath();
        const wide = max(150, width * 0.24);
        for (let i = 0; i < 4; i++) {
            const x = drifted(i * (width + wide * 2) / 4 + fxNoise(58, i) * wide * 0.5, 5, width + wide * 2) - wide;
            const y = horizon - p.far * (0.84 + fxNoise(59, i) * 0.22);
            for (let [dx, dy, w, h] of [[0, 0, 0.5, 0.1], [-0.24, -0.05, 0.2, 0.09], [0.04, -0.09, 0.22, 0.12], [0.27, -0.04, 0.17, 0.08]]) {
                ctx.moveTo(x + (dx + w) * wide, y + dy * wide);
                ctx.ellipse(x + dx * wide, y + dy * wide, w * wide, h * min(wide, p.far * 1.8), 0, 0, TWO_PI);
            }
        }
        ctx.fill();
    }

    // Clouds: more, denser and greyer as cover rises. drawSceneLight tints them later.
    ctx.fillStyle = rgbCss(mixRgb([255, 255, 255], [168, 177, 190], cover), 0.45 + cover * 0.4 + 0.25 * sun);
    for (let i = 0; i < 8; i++) {
        ctx.globalAlpha = constrain(3 + cover * 5 - i, 0, 1); // Later clouds fade in with cover
        if (!ctx.globalAlpha) break;
        const x = drifted(i * 0.37 % 1 * (width + 200), 15 + i % 3 * 3, width + 200) - 100;
        const y = 45 * size + sin(i * 2.5) * min(32, horizon * 0.12);
        ctx.beginPath();
        for (let [dx, dy, w, h] of [[0, 0, 45, 22], [-32, 8, 34, 18], [32, 8, 34, 18], [-14, -9, 28, 18], [16, -7, 28, 17]]) {
            ctx.moveTo(x + (dx + w) * size, y + dy * size);
            ctx.ellipse(x + dx * size, y + dy * size, w * size, h * size, 0, 0, TWO_PI);
        }
        ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawBirds(p, sky);

    // Far land, softened by the colour of the air in front of it
    const land = [landKey(p), landSeason()].join();
    const farTop = horizon - p.far * 1.35, nearTop = horizon - p.mid * 0.2;
    drawLandLayer('far', land, farTop, horizon + 2, c => paintFarLand(c, p, seasonPalette()));
    if (air && air.dust > 0) {
        ctx.globalAlpha = air.dust;
        drawLandLayer('farDust', land, farTop, horizon + 2, c => paintFarLand(c, p, dustedPalette()));
        ctx.globalAlpha = 1;
    }
    const haze = ctx.createLinearGradient(0, horizon - p.far, 0, horizon);
    const distance = mixRgb(low, top, 0.55 * sky.stars); // Hills stay darker than the sky at night
    haze.addColorStop(0, rgbCss(distance, 0.4 * sky.stars));
    haze.addColorStop(1, rgbCss(distance, 0.22 + 0.2 * sky.stars + 0.2 * (1 - smooth01(abs(sky.height) / 0.6)) + cover * 0.12));
    ctx.fillStyle = haze;
    hillPath(ctx, p, 0);
    ctx.fill();

    if (fxLoad.level < 1) drawPrecipitation({ x: 0, y: 0, w: width, h: horizon + p.mid * 0.2 }, 'back');

    // Fields, fence and bed. The hedges' tops move over them, and so does the grass unless it is still.
    const still = reducedMotion.matches || fxLoad.level >= 2;
    const calm = still ? 2 : min(1, fxLoad.level);
    const nearKey = [land, calm].join();
    const hedgeTop = horizon - p.mid * 0.2, hedgeFoot = horizon + p.mid * 0.36;
    const stir = still ? 0 : windLean(width / 2, 1.3, 0.7) * 1.3 * p.k;
    const dusted = paint => {
        if (!air || air.dust <= 0) return;
        ctx.globalAlpha = air.dust;
        paint(dustedPalette);
        ctx.globalAlpha = 1;
    };
    const fields = (name, palette) => drawLandLayer(name, nearKey, nearTop, p.h, c => paintNearLand(c, p, palette(), calm));
    const tops = (name, palette) => drawLandLayer(name, land, hedgeTop, hedgeFoot, c => paintHedgeTops(c, p, palette()), stir);
    fields('near', seasonPalette);
    dusted(palette => fields('nearDust', palette));
    tops('hedge', seasonPalette);
    dusted(palette => tops('hedgeDust', palette));
    const [kind, strength] = edgeLight(sky);
    if (strength > 0.01) {
        const bare = seasonPalette().treeAlpha < 0.5;
        ctx.globalAlpha = strength;
        drawLandLayer('light', [landKey(p), kind, bare].join(), farTop, p.feet, c => paintEdgeLight(c, p, kind, bare));
        drawLandLayer('hedgeLight', [landKey(p), kind].join(), hedgeTop, hedgeFoot, c => paintHedgeLight(c, p, kind), stir);
        ctx.globalAlpha = 1;
    }
    drawFieldTrees(p, land, kind, strength);
    if (!still) {
        const now = seasonPalette();
        const grass = air && air.dust > 0 ? mixRgb(now.grass, dustedPalette().grass, air.dust) : now.grass;
        paintGrass(ctx, p, { grass, snow: max(now.snow, air ? air.dust * 0.75 : 0) }, calm ? [] : [2], true, (x, i) => windLean(x, 2.1, i * 0.9));
    }
    drawCrater(p);
    drawFireflies(p);
    ctx.restore();

    // Every dawn has a little mist lying in the fields. Humid ones have fog as well.
    drawFog([[horizon - p.far * 0.05, p.mid * 0.9, 1.2, 4, 0.75], [horizon + p.mid * 0.45, p.mid * 0.6, 0.9, 7, 0.6]], dawnMist(sky));

    // Weather behind the plants
    drawFog([[horizon - p.far * 0.2, max(80, p.far * 0.9), 1, 5, 0.8], [p.verge, max(60, p.mid * 0.8), 0.8, 9, 0.9]]);
    drawPrecipitation({ x: 0, y: 0, w: width, h: p.h - 40 }, 'far');
}

// === GROW WORKSHOP ===
// The indoor scene: a grow room in a converted timber barn. From back to front: the view through the
// window, the room, the evening dark, the lamps and their light, then the plants. Everything but the
// view is painted once and kept. Quiet, dark wood behind the plants, so that they stand out.
//
// Measured like landPlan(), in field coordinates: the bench under the pots' feet, a tray and its lamp
// in every slot, and the window between the drawers and the beam.
function workshopPlan() {
    const g = growingLayout();
    const m = metrics();
    const k = m.k;
    const slots = max(trayCount(), plants.length);
    const area = g.plantArea.w;
    const feet = g.field.h - 44 * k; // Where layoutPlants stands every pot
    const top = g.plantArea.y - g.field.y; // In portrait the details panel is above this
    const beam = m.portrait ? max(26 * k, top - 5 * k) : constrain(g.field.h * 0.07, 9 * k, 60 * k);
    const beamFoot = beam + 9 * k;
    const bench = feet - 20 * k; // Its far edge
    const drawerH = constrain((bench - beamFoot) * 0.15, 18 * k, 62 * k);
    const drawers = bench - drawerH;
    const ww = min(area * 0.42, 440 * k);
    const sill = drawers - 9 * k;
    const wh = min(sill - beamFoot - 9 * k, ww * (m.portrait ? 1.1 : 0.72));
    return {
        k, w: width, h: g.field.h + 40, area, slots, slotW: area / slots, feet, beam, beamFoot, bench, drawers, drawerH,
        front: feet + 7 * k, // The bench's near edge. Labels are on the dark boards below it.
        lamp: max(beamFoot + 17 * k, feet - 300 * k), // The lamps' lower edge
        led: player.inventory.lights.power >= 150,
        reservoir: player.inventory.reservoir, drip: player.inventory.dripFeed,
        water: ceil(player.inventory.tank / RESERVOIR.holds * 20) / 20, // How full the tank is drawn
        window: { x: (area - ww) / 2, y: sill - wh, w: ww, h: wh }
    };
}

const workshopKey = p => [p.w, p.h, p.k, p.area, p.slots, p.beam].join();
const toned = (c, by) => rgbCss(c.map(v => min(255, v * by)));

const WOOD = { wall: [78, 54, 36], beam: [104, 70, 42], bench: [164, 112, 66], apron: [50, 33, 23] };
const DEEP_GREEN = [40, 66, 50];
const BRASS = [214, 160, 78];
const STEEL = [146, 150, 146];

// The grower's window looks out on the land of outdoor mode, a little further off
function windowPlan(p) {
    const { x, y, w, h } = p.window;
    const v = { horizon: y + h * 0.68, far: h * 0.44, barnX: x + w * 0.2, foot: y + h };
    // The mill stands where the near hill comes up furthest over its foot
    const climb = at => hillTop(v, 1, at) - hillTop(v, 2, at);
    v.millX = [0.64, 0.69, 0.74, 0.79, 0.84].map(t => x + w * t).reduce((a, b) => climb(b) > climb(a) ? b : a);
    return v;
}

function drawWindowView(p) {
    const ctx = drawingContext;
    const { x, y, w, h } = p.window;
    const v = windowPlan(p);
    const sky = skyState();
    const cover = shownCover || 0;
    const { top, low } = skyTones(sky, cover);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    const gradient = ctx.createLinearGradient(0, y, 0, v.horizon);
    for (let t of [0, 0.5, 1]) gradient.addColorStop(t, rgbCss(mixRgb(top, low, t * t)));
    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, w, h);

    if (sky.stars > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.8 * sky.stars})`;
        for (let i = 0; i < 22; i++) ctx.fillRect(x + fxNoise(81, i) * w, y + fxNoise(82, i) * h * 0.6, 1.4, 1.4);
    }
    const size = constrain(h * 0.075, 5, 20);
    const orb = (across, lift, alpha, colour, halo) => {
        if (alpha <= 0) return;
        const ox = x + w * (0.5 + across * 0.44), oy = v.horizon - v.far * 0.6 - lift * h * 0.26;
        ctx.globalAlpha = alpha * (1 - cover * 0.6);
        for (let [r, a] of [[2.6, 0.14], [1.7, 0.25], [1, 1]]) {
            ctx.fillStyle = rgbCss(r > 1 ? halo : colour, a);
            discs(ctx, [[ox, oy, size * r]]);
        }
        ctx.globalAlpha = 1;
    };
    orb(sky.moonX, sky.moonLift, sky.moonAlpha, [232, 234, 246], [170, 190, 255]);
    orb(sky.sunX, sky.sunLift, sky.sunAlpha, mixRgb([255, 196, 116], [255, 252, 218], smooth01(sky.height / 0.6)), [255, 226, 150]);

    ctx.fillStyle = rgbCss(mixRgb([255, 255, 255], low, 0.25), 0.4 + cover * 0.3);
    discs(ctx, [[0.2, 0.2, 0.13], [0.27, 0.16, 0.1], [0.71, 0.33, 0.12], [0.63, 0.37, 0.1]].map(([cx, cy, r]) => [x + cx * w, y + cy * h, r * w, 0.24]));

    // The land is painted for daylight and takes the colour of the hour, as it does outdoors
    const scale = pixelDensity();
    const land = landCanvas('view', [workshopKey(p), landSeason()].join(), w, h, c => {
        c.translate(-x, -y);
        paintWindowLand(c, p, v, seasonPalette());
    });
    ctx.drawImage(land, x, y, land.width / scale, land.height / scale);
    if (min(...sky.light) < 253) {
        const dark = 1 - 0.45 * (1 - smooth01((sky.height + 0.5) / 0.7));
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = rgbCss(sky.light.map(c => c * dark));
        ctx.beginPath();
        hillPath(ctx, v, 0, false);
        ctx.lineTo(width + 12, v.foot);
        ctx.lineTo(0, v.foot);
        ctx.fill();
    }
    drawWindowRain(p.window, p.k);
    ctx.restore();
}

function paintWindowLand(ctx, p, v, land) {
    paintFarLand(ctx, v, land);
    const field = ctx.createLinearGradient(0, v.horizon, 0, v.foot);
    field.addColorStop(0, rgbCss(mixRgb(land.nearHill, land.grass, 0.5)));
    field.addColorStop(1, toned(land.grass, 0.72));
    ctx.fillStyle = field;
    ctx.fillRect(p.window.x, v.horizon, p.window.w, v.foot - v.horizon + 1);
    ctx.strokeStyle = toned(land.soil, 1.1); // Crop rows, drawing together with distance
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = max(1, p.window.h * 0.018);
    ctx.beginPath();
    const cx = p.window.x + p.window.w / 2;
    for (let i = -9; i <= 9; i++) {
        ctx.moveTo(cx + i * p.window.w * 0.09, v.horizon + 1);
        ctx.lineTo(cx + i * p.window.w * 0.2, v.foot);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = toned(hedgeColour(land), 0.6);
    for (let i = 0; i < 26; i++) discs(ctx, [[p.window.x + i / 25 * p.window.w, v.horizon + 1, v.far * (0.05 + fxNoise(83, i) * 0.04), 0.8]]);
}

// A board or beam with grain along it
function paintTimber(ctx, x, y, w, h, colour, seed) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = rgbCss(colour);
    ctx.fillRect(x, y, w, h);
    const along = w > h;
    const long = along ? w : h, wide = along ? h : w;
    const lines = max(2, round(wide / 5));
    ctx.lineWidth = 1;
    for (let i = 0; i < lines; i++) {
        ctx.strokeStyle = fxNoise(seed, i) < 0.5 ? 'rgba(24, 12, 6, 0.24)' : 'rgba(255, 214, 160, 0.07)';
        const at = (i + fxNoise(seed + 1, i)) / lines * wide, wave = 1.5 * fxNoise(seed + 2, i);
        ctx.beginPath();
        for (let n = 0; n <= 8; n++) {
            const l = long * n / 8, a = at + sin(n * 1.7 + i) * wave;
            if (along) ctx.lineTo(x + l, y + a);
            else ctx.lineTo(x + a, y + l);
        }
        ctx.stroke();
    }
    ctx.restore();
}

// The walls, roof and furniture. The window's panes are left clear for the view behind.
function paintWorkshop(ctx, p) {
    const { k, beam, beamFoot, bench, drawers, drawerH, area, w } = p;

    // Upright boards, each a little different
    const board = 27 * k;
    for (let i = 0; i * board < w; i++) {
        paintTimber(ctx, i * board, 0, board, bench + 2, WOOD.wall.map(v => v * (0.8 + fxNoise(71, i) * 0.26)), 200 + i * 5);
        ctx.fillStyle = 'rgba(18, 10, 6, 0.7)';
        ctx.fillRect(i * board, 0, max(1, 1.3 * k), bench);
    }

    // The roof: dark boards, with rafters running up into them from the beam
    const roof = ctx.createLinearGradient(0, 0, 0, beam);
    roof.addColorStop(0, 'rgb(28, 19, 14)');
    roof.addColorStop(1, 'rgb(46, 31, 21)');
    ctx.fillStyle = roof;
    ctx.fillRect(0, 0, w, beam);
    const span = max(74 * k, area / 6);
    const middle = area / 2;
    for (let i = -ceil(w / span); i <= ceil(w / span); i++) {
        const foot = middle + (i + 0.5) * span;
        if (foot < -span || foot > w + span) continue;
        const lean = (middle - foot) * min(0.5, beam / 260); // They draw together towards the ridge
        const half = 5.5 * k;
        for (let [shift, colour] of [[2.5 * k, 'rgba(10, 6, 4, 0.55)'], [0, toned(WOOD.beam, 0.8)], [-half * 0.55, toned(WOOD.beam, 1.04)]]) {
            const wide = shift < 0 ? half * 0.35 : half;
            ctx.fillStyle = colour;
            ctx.beginPath();
            ctx.moveTo(foot + shift - wide, beam + 2);
            ctx.lineTo(foot + shift + wide, beam + 2);
            ctx.lineTo(foot + shift + lean + wide * 0.75, -2);
            ctx.lineTo(foot + shift + lean - wide * 0.75, -2);
            ctx.fill();
        }
    }

    // Posts and their curved braces, and the beam they carry
    const post = 11 * k;
    const posts = area < w ? [0, area - post / 2, w - post] : [0, w - post];
    posts.forEach((x, i) => {
        paintTimber(ctx, x, beam, post, bench - beam, WOOD.beam.map(v => v * 0.86), 400 + i * 7);
        ctx.fillStyle = 'rgba(12, 7, 4, 0.4)';
        ctx.fillRect(x + post, beam, 3 * k, bench - beam);
        const reach = min(30 * k, (drawers - beamFoot) * 0.4);
        ctx.strokeStyle = toned(WOOD.beam, 0.82);
        ctx.lineWidth = 6 * k;
        ctx.beginPath();
        for (let side of [-1, 1]) {
            ctx.moveTo(x + post / 2, beamFoot + reach);
            ctx.quadraticCurveTo(x + post / 2 + side * reach * 0.3, beamFoot + reach * 0.3, x + post / 2 + side * reach, beamFoot);
        }
        ctx.stroke();
    });
    ctx.fillStyle = 'rgba(10, 6, 4, 0.42)';
    ctx.fillRect(0, beamFoot, w, 5 * k);
    paintTimber(ctx, 0, beam, w, beamFoot - beam, WOOD.beam, 440);
    ctx.fillStyle = 'rgba(255, 214, 156, 0.28)';
    ctx.fillRect(0, beam, w, max(1, k));

    paintWindowFrame(ctx, p);

    // Tools on a rail either side of the window, and over the end of the bench
    const { window: win } = p;
    const rail = beamFoot + max(9 * k, (win.y - beamFoot) * 0.6);
    const room = drawers - rail;
    const long = min(room * 0.72, 74 * k);
    const side = (x1, x2, tools, seed) => {
        const wide = x2 - x1;
        if (wide < 30 * k || long < 18 * k) return;
        ctx.fillStyle = 'rgba(12, 7, 4, 0.4)';
        ctx.fillRect(x1, rail + 3 * k, wide, 2.5 * k);
        ctx.fillStyle = toned(WOOD.beam, 1.05);
        ctx.fillRect(x1, rail, wide, 3.5 * k);
        const count = min(tools.length, max(2, floor(wide / (25 * k))));
        for (let i = 0; i < count; i++) paintTool(ctx, tools[(i + seed) % tools.length], x1 + wide * (i + 0.5) / count, rail + 1.5 * k, long * (0.88 + fxNoise(72, i + seed) * 0.12));
    };
    side(post + 7 * k, win.x - 15 * k, ['trowel', 'twine', 'fork', 'shears'], 0);
    side(win.x + win.w + 15 * k, area - (area < w ? post : post + 7 * k), ['shears', 'trowel', 'twine', 'fork'], 0);

    // Seed drawers along the back of the bench. At its free end they stand higher.
    paintDrawers(ctx, 0, w, drawers, drawerH, p, 0);
    if (area < w) {
        const { x1, x2, stack, fan, shelf: cat, size } = barnPlaces(p);
        for (let i = 1; i <= stack; i++) paintDrawers(ctx, x1, x2, drawers - drawerH * i, drawerH, p, i * 40);
        const shelf = drawers - drawerH * stack;
        ctx.fillStyle = toned(WOOD.beam, 1.1);
        ctx.fillRect(x1 - 3 * k, shelf - 3 * k, x2 - x1 + 6 * k, 4 * k);
        paintJars(ctx, x1, cat.x - 24 * size, shelf - 3 * k, k);
        const above = shelf - 22 * k - rail;
        if (above > 24 * k) {
            ctx.fillStyle = toned(WOOD.beam, 1.05);
            const end = fan ? fan.x - fan.r * 1.16 - 4 * k : x2 - 6 * k, from = x1 + 24 * k; // The plant tag hangs before them
            ctx.fillRect(x1 + 6 * k, rail, end - x1 - 6 * k, 3.5 * k);
            const tools = ['can', 'shears', 'trowel', 'fork'].slice(0, max(1, floor((end - from) / (24 * k))));
            tools.forEach((tool, i) => paintTool(ctx, tool, from + (end - from) * (i + 0.5) / tools.length, rail + 1.5 * k, min(above * 0.9, 80 * k)));
        }
    }

    paintBench(ctx, p);
    paintBarnFittings(ctx, p);
    for (let i = 0; i < p.slots; i++) paintTray(ctx, p, i);

    // Corners fall away into shade, which keeps the eye on the bench
    const shade = ctx.createRadialGradient(area / 2, bench, area * 0.25, area / 2, bench, max(area, bench) * 0.85);
    shade.addColorStop(0, 'rgba(12, 7, 5, 0)');
    shade.addColorStop(1, 'rgba(12, 7, 5, 0.5)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, bench);

    ctx.clearRect(win.x, win.y, win.w, win.h);
    paintGlazing(ctx, win, k);
}

function paintWindowFrame(ctx, { window: { x, y, w, h }, k }) {
    const t = 6 * k;
    ctx.fillStyle = 'rgba(10, 6, 4, 0.45)';
    ctx.fillRect(x - t + 3 * k, y - t + 4 * k, w + t * 2, h + t * 2);
    ctx.fillStyle = toned(DEEP_GREEN, 1.25);
    ctx.fillRect(x - t, y - t, w + t * 2, h + t * 2);
    ctx.fillStyle = toned(DEEP_GREEN, 1.75);
    ctx.fillRect(x - t, y - t, w + t * 2, 1.5 * k);
    ctx.fillStyle = toned(WOOD.bench, 0.86); // Sill
    ctx.fillRect(x - t * 1.7, y + h + t * 0.4, w + t * 3.4, t * 0.9);
}

function paintGlazing(ctx, { x, y, w, h }, k) {
    const bar = 3 * k;
    ctx.fillStyle = toned(DEEP_GREEN, 1.25);
    for (let i = 1; i < 4; i++) ctx.fillRect(x + w * i / 4 - bar / 2, y, bar, h);
    ctx.fillRect(x, y + h * 0.42, w, bar);
    ctx.fillStyle = 'rgba(8, 14, 10, 0.4)';
    ctx.fillRect(x, y, w, 2 * k);
    ctx.fillRect(x, y, 2 * k, h);
}

function paintDrawers(ctx, x1, x2, y, h, p, seed) {
    const { k } = p;
    ctx.fillStyle = toned(DEEP_GREEN, 0.42);
    ctx.fillRect(x1, y, x2 - x1, h);
    const count = max(1, round((x2 - x1) / (h * 1.75)));
    const w = (x2 - x1) / count, gap = 1.5 * k;
    for (let i = 0; i < count; i++) {
        const x = x1 + i * w;
        const worn = 0.82 + fxNoise(73, i + seed) * 0.28;
        ctx.fillStyle = toned(DEEP_GREEN, worn);
        ctx.fillRect(x + gap, y + gap, w - gap * 2, h - gap * 2);
        ctx.fillStyle = toned(DEEP_GREEN, worn * 1.45);
        ctx.fillRect(x + gap, y + gap, w - gap * 2, max(1, k));
        // A paper label in its brass holder, and a knob
        ctx.fillStyle = 'rgb(176, 156, 116)';
        ctx.fillRect(x + w / 2 - h * 0.24, y + h * 0.24, h * 0.48, h * 0.24);
        ctx.fillStyle = toned(BRASS, 0.85);
        discs(ctx, [[x + w / 2, y + h * 0.7, h * 0.085]]);
    }
}

function paintJars(ctx, x1, x2, foot, k) {
    const count = floor((x2 - x1) / (24 * k));
    for (let i = 0; i < count; i++) {
        const kind = floor(fxNoise(74, i) * 3);
        const x = x1 + (i + 0.5) * (x2 - x1) / count, w = (12 + fxNoise(75, i) * 4) * k, h = (11 + fxNoise(76, i) * 6) * k;
        ctx.fillStyle = [toned([150, 84, 52], 0.9), toned([126, 146, 122], 0.8), toned([190, 134, 66], 0.8)][kind];
        if (kind) {
            ctx.fillRect(x - w / 2, foot - h, w, h);
            ctx.fillStyle = 'rgba(255, 240, 210, 0.28)';
            ctx.fillRect(x - w * 0.34, foot - h * 0.9, w * 0.14, h * 0.75);
            ctx.fillStyle = toned(BRASS, 0.7);
            ctx.fillRect(x - w * 0.42, foot - h - 2.5 * k, w * 0.84, 3 * k);
        } else { // Stacked clay pots
            ctx.beginPath();
            [[-0.5, -1], [0.5, -1], [0.36, 0], [-0.36, 0]].forEach(([dx, dy]) => ctx.lineTo(x + dx * w, foot + dy * h));
            ctx.fill();
            ctx.fillRect(x - w * 0.58, foot - h, w * 1.16, h * 0.28);
        }
    }
}

// One tool of height 1, hanging from its hook at (0, 0)
function paintTool(ctx, kind, x, y, size) {
    ctx.save();
    for (let shadow of [true, false]) {
        ctx.save();
        ctx.translate(x + (shadow ? size * 0.05 : 0), y + (shadow ? size * 0.04 : 0));
        ctx.scale(size, size);
        const paint = colour => { ctx.fillStyle = ctx.strokeStyle = shadow ? 'rgba(10, 6, 4, 0.4)' : colour; };
        const handle = toned([176, 108, 56], 0.95), metal = toned(STEEL, 0.9);
        ctx.lineCap = 'round';
        const line = (width, ...points) => {
            ctx.lineWidth = width;
            ctx.beginPath();
            points.forEach(([px, py]) => ctx.lineTo(px, py));
            ctx.stroke();
        };
        if (kind === 'trowel' || kind === 'fork') {
            paint(handle);
            line(0.11, [0, 0.07], [0, 0.36]);
            paint(metal);
            line(0.045, [0, 0.4], [0, 0.56]);
            if (kind === 'trowel') {
                ctx.beginPath();
                ctx.moveTo(-0.12, 0.55);
                ctx.quadraticCurveTo(-0.15, 0.82, 0, 1);
                ctx.quadraticCurveTo(0.15, 0.82, 0.12, 0.55);
                ctx.fill();
            } else {
                line(0.05, [-0.13, 0.95], [-0.13, 0.62], [0.13, 0.62], [0.13, 0.95]);
                line(0.05, [0, 0.58], [0, 0.98]);
            }
        } else if (kind === 'shears') {
            paint(toned([190, 84, 46], 0.95));
            for (let side of [-1, 1]) {
                ctx.lineWidth = 0.055;
                ctx.beginPath();
                ctx.ellipse(side * 0.1, 0.17, 0.075, 0.15, side * 0.15, 0, TWO_PI);
                ctx.stroke();
            }
            paint(metal);
            line(0.07, [-0.07, 0.33], [0.05, 0.88]);
            line(0.07, [0.07, 0.33], [-0.05, 0.88]);
        } else if (kind === 'twine') {
            paint(toned([196, 156, 96], 0.9));
            for (let r of [0.19, 0.14, 0.09]) {
                ctx.lineWidth = 0.05;
                ctx.beginPath();
                ctx.ellipse(0, 0.28, r, r * 1.25, 0, 0, TWO_PI);
                ctx.stroke();
            }
            line(0.03, [0.1, 0.46], [0.13, 0.7]);
        } else { // A watering can by its handle
            paint(toned([92, 126, 104], 0.95));
            ctx.lineWidth = 0.05;
            ctx.beginPath();
            ctx.ellipse(0, 0.2, 0.16, 0.18, 0, PI, TWO_PI);
            ctx.stroke();
            ctx.fillRect(-0.2, 0.22, 0.4, 0.4);
            line(0.07, [0.18, 0.52], [0.42, 0.24]);
            line(0.1, [0.38, 0.19], [0.47, 0.29]);
        }
        ctx.restore();
    }
    ctx.restore();
}

function paintBench(ctx, p) {
    const { k, w, h, bench, front } = p;
    ctx.fillStyle = 'rgba(10, 6, 4, 0.5)';
    ctx.fillRect(0, bench - 3 * k, w, 4 * k);
    const planks = 3;
    for (let i = 0; i < planks; i++) { // Wider as they come nearer
        const y1 = lerp(bench, front, pow(i / planks, 1.3)), y2 = lerp(bench, front, pow((i + 1) / planks, 1.3));
        paintTimber(ctx, 0, y1, w, y2 - y1 + 0.5, WOOD.bench.map(v => v * (0.74 + i * 0.09)), 460 + i * 9);
        ctx.fillStyle = 'rgba(40, 22, 10, 0.55)';
        ctx.fillRect(0, y1, w, max(1, 0.8 * k));
    }
    // Years of use: rings left by pots, spilt soil and scratches
    for (let i = 0; i < w / (34 * k); i++) {
        const x = fxNoise(77, i) * w, y = lerp(bench + 4 * k, front - 3 * k, fxNoise(78, i));
        if (i % 3 === 0) {
            ctx.strokeStyle = 'rgba(58, 32, 16, 0.34)';
            ctx.lineWidth = 1.4 * k;
            ctx.beginPath();
            ctx.ellipse(x, y, 13 * k, 3.4 * k, 0, 0.4, TWO_PI);
            ctx.stroke();
        } else {
            ctx.fillStyle = i % 3 === 1 ? 'rgba(46, 27, 16, 0.6)' : 'rgba(255, 220, 166, 0.2)';
            discs(ctx, [[x, y, 2.4 * k, 0.45], [x + 5 * k, y + k, 1.3 * k, 0.5], [x - 4 * k, y + 0.5 * k, 1 * k, 0.5]]);
        }
    }
    // Worn front edge, then dark boards that the labels read well on
    const edge = 4 * k;
    paintTimber(ctx, 0, front, w, edge, WOOD.bench.map(v => v * 1.08), 490);
    ctx.fillStyle = 'rgba(255, 222, 170, 0.35)';
    ctx.fillRect(0, front, w, max(1, k));
    paintTimber(ctx, 0, front + edge, w, h - front - edge, WOOD.apron, 495);
    const under = ctx.createLinearGradient(0, front + edge, 0, front + edge + 14 * k);
    under.addColorStop(0, 'rgba(8, 5, 3, 0.7)');
    under.addColorStop(1, 'rgba(8, 5, 3, 0.1)');
    ctx.fillStyle = under;
    ctx.fillRect(0, front + edge, w, h - front - edge);
}

// A shallow tray for each slot. The fifth is new: bright copper beside the old green tin.
function paintTray(ctx, p, i) {
    const { k, slotW, feet } = p;
    const isNew = i >= BASE_TRAYS;
    const metal = isNew ? [206, 122, 66] : [74, 104, 84];
    const x = slotW * (i + 0.5), half = min(slotW * 0.46, 66 * k);
    const back = feet - 13 * k, lip = feet + 0.5 * k, inset = 6 * k;
    const shape = (dx, y1, y2, colour) => {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.moveTo(x - half + inset + dx, y1);
        ctx.lineTo(x + half - inset - dx, y1);
        ctx.lineTo(x + half - dx, y2);
        ctx.lineTo(x - half + dx, y2);
        ctx.fill();
    };
    ctx.fillStyle = 'rgba(28, 14, 7, 0.5)';
    discs(ctx, [[x, feet + 4 * k, half * 1.06, 4.5 * k / (half * 1.06)]]);
    shape(0, back, lip, toned(metal, 1.05));
    shape(3 * k, back + 2.5 * k, lip - 0.5 * k, toned(metal, 0.42));
    ctx.fillStyle = 'rgba(66, 42, 26, 0.75)'; // Loose soil inside
    discs(ctx, [[x, feet - 5 * k, half * 0.74, 4 * k / (half * 0.74)]]);
    ctx.fillStyle = toned(metal, 0.86);
    ctx.fillRect(x - half, lip, half * 2, 5.5 * k);
    ctx.fillStyle = toned(metal, isNew ? 1.6 : 1.5);
    ctx.fillRect(x - half, lip, half * 2, 1.3 * k);
    ctx.fillStyle = toned(BRASS, isNew ? 1.15 : 0.8);
    for (let side of [-1, 1]) discs(ctx, [[x + side * (half - 5 * k), lip + 3.4 * k, 1.4 * k]]);
}

// --- Watering ---
// The reservoir: a tank with a window in its side that shows the water, on the free end of the bench,
// or on a shelf by the window in portrait. A hose runs from it along the back of the bench with a
// tap at every tray. The drip feed adds bottles of N, P and K, and a stake that bends over each pot.
const FEED_COLOURS = { nitrogen: [104, 176, 92], phosphorus: [196, 110, 170], potassium: [226, 160, 62] };
function tankPlace(p) {
    const { k, area, w, window: win } = p;
    if (area < w) {
        const h = min(74 * k, p.feet - p.beamFoot - 22 * k);
        return { x: area + 20 * k, y: p.feet - 2 * k - h, w: 52 * k, h };
    }
    const x = win.x + win.w + 13 * k, wide = min(46 * k, w - x - 14 * k);
    return { x: x + (w - 12 * k - x - wide) / 2, y: p.lamp + 12 * k, w: wide, h: min(58 * k, (p.drawers - p.lamp) * 0.3), shelf: true };
}

function paintWatering(ctx, p) {
    const { k, slotW, bench, feet } = p;
    const t = tankPlace(p);
    const hose = p.drip ? [96, 170, 120] : [44, 58, 54];
    const y = bench + 2.5 * k;
    const pipe = (colour, width, ...points) => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.beginPath();
        points.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py));
        ctx.stroke();
    };
    ctx.lineCap = ctx.lineJoin = 'round';
    const out = [t.x + t.w * (t.shelf ? 0.5 : 0.12), t.y + t.h - 5 * k];
    const run = [[slotW * 0.5 - 20 * k, y], [out[0], y], out];
    pipe('rgba(14, 8, 5, 0.5)', 4.5 * k, ...run.map(([px, py]) => [px + k, py + 2 * k]));
    pipe(toned(hose, 0.75), 4 * k, ...run);
    pipe(toned(hose, 1.25), 1.2 * k, ...run.map(([px, py]) => [px, py - 0.8 * k]));
    for (let i = 0; i < p.slots; i++) {
        const x = slotW * (i + 0.5), side = min(slotW * 0.4, 50 * k);
        ctx.fillStyle = toned(BRASS, 1.05); // The tap
        ctx.fillRect(x - side - 2.5 * k, y - 3 * k, 5 * k, 7 * k);
        if (!p.drip) continue;
        const top = feet - 46 * k;
        ctx.strokeStyle = toned(hose, 1.1);
        ctx.lineWidth = 2.4 * k;
        ctx.beginPath();
        ctx.moveTo(x - side, y);
        ctx.lineTo(x - side, top + 8 * k);
        ctx.quadraticCurveTo(x - side, top, x - side + 9 * k, top);
        ctx.lineTo(x - side + 16 * k, top + 4 * k);
        ctx.stroke();
        if (p.water > 0) {
            ctx.fillStyle = 'rgb(150, 214, 240)';
            discs(ctx, [[x - side + 17 * k, top + 9 * k, 2 * k, 1.4]]);
        }
    }

    // The tank
    ctx.fillStyle = 'rgba(12, 7, 4, 0.45)';
    if (t.shelf) ctx.fillRect(t.x - 5 * k, t.y + t.h + 3 * k, t.w + 12 * k, 4 * k);
    else discs(ctx, [[t.x + t.w / 2 + 3 * k, t.y + t.h, t.w * 0.62, 0.12]]);
    if (t.shelf) {
        ctx.fillStyle = toned(WOOD.beam, 1.25);
        ctx.fillRect(t.x - 6 * k, t.y + t.h - k, t.w + 12 * k, 4 * k);
    }
    const body = ctx.createLinearGradient(t.x, 0, t.x + t.w, 0);
    [[0, 0.6], [0.25, 1.25], [0.6, 0.95], [1, 0.5]].forEach(([at, by]) => body.addColorStop(at, toned([92, 134, 140], by)));
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.roundRect(t.x, t.y, t.w, t.h, 5 * k);
    ctx.fill();
    ctx.fillStyle = 'rgba(16, 26, 28, 0.5)';
    for (let at of [0.1, 0.86]) ctx.fillRect(t.x, t.y + t.h * at, t.w, 1.6 * k);
    ctx.fillStyle = toned(BRASS, 0.9);
    ctx.fillRect(t.x + t.w * 0.36, t.y - 4 * k, t.w * 0.28, 4.5 * k);
    const glass = { x: t.x + t.w * 0.3, y: t.y + t.h * 0.18, w: t.w * 0.4, h: t.h * 0.62 };
    ctx.fillStyle = 'rgb(18, 28, 32)';
    ctx.fillRect(glass.x - 1.5 * k, glass.y - 1.5 * k, glass.w + 3 * k, glass.h + 3 * k);
    ctx.fillStyle = p.water * RESERVOIR.holds > RESERVOIR.low ? 'rgb(88, 184, 226)' : 'rgb(240, 172, 70)';
    ctx.fillRect(glass.x, glass.y + glass.h * (1 - p.water), glass.w, glass.h * p.water);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    for (let i = 1; i < 4; i++) ctx.fillRect(glass.x, glass.y + glass.h * i / 4, glass.w * 0.35, max(1, k));

    if (!p.drip) return;
    FEEDS.forEach((feed, i) => {
        const w = t.shelf ? t.w * 0.26 : 13 * k, h = w * 1.7;
        const x = t.shelf ? t.x + t.w * (0.5 + (i - 1) * 0.34) : t.x + t.w + (13 + i * 17) * k;
        const foot = t.shelf ? t.y + t.h + 5 * k + h : feet;
        ctx.fillStyle = toned(FEED_COLOURS[feed], 0.95);
        ctx.beginPath();
        ctx.roundRect(x - w / 2, foot - h, w, h, 2 * k);
        ctx.fill();
        ctx.fillRect(x - w * 0.2, foot - h - 3.5 * k, w * 0.4, 4 * k);
        ctx.fillStyle = 'rgb(250, 243, 224)';
        ctx.font = `800 ${w * 0.8}px ${UI_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(FEED_LETTERS[feed], x, foot - h * 0.45);
    });
}

// --- Lamps ---
// The starter lamps are old enamel shades with amber bulbs, one over each tray, and each lights its own.
// Better lights are two long LED bars, whose cleaner light runs together over the whole bench.
const LAMP_LIGHT = { shade: [255, 194, 112], led: [255, 238, 214] };
const lampBars = p => [0, 1].map(i => ({ x: p.area * (0.25 + i * 0.5), half: p.area * 0.225 }));

function paintLamps(ctx, p) {
    const { k, lamp, beamFoot, slotW } = p;
    const cord = (x, foot) => {
        ctx.strokeStyle = 'rgb(24, 18, 14)';
        ctx.lineWidth = 1.6 * k;
        ctx.beginPath();
        ctx.moveTo(x, beamFoot - 3 * k);
        ctx.lineTo(x, foot);
        ctx.stroke();
    };
    if (p.led) {
        for (let { x, half } of lampBars(p)) {
            const h = 7 * k, y = lamp - h - 3 * k;
            for (let side of [-1, 1]) cord(x + side * half * 0.72, y);
            ctx.fillStyle = 'rgb(66, 74, 74)'; // Cooling fins
            for (let fx = x - half + 5 * k; fx < x + half - 4 * k; fx += 5 * k) ctx.fillRect(fx, y - 3 * k, 2.4 * k, 4 * k);
            const metal = ctx.createLinearGradient(0, y, 0, y + h);
            metal.addColorStop(0, 'rgb(226, 232, 228)');
            metal.addColorStop(1, 'rgb(128, 138, 136)');
            ctx.fillStyle = metal;
            ctx.fillRect(x - half, y, half * 2, h);
            ctx.fillStyle = 'rgb(255, 250, 244)'; // Diodes: mostly white, some rose
            ctx.fillRect(x - half + 3 * k, y + h, half * 2 - 6 * k, 3 * k);
            ctx.fillStyle = 'rgb(255, 150, 176)';
            for (let dx = x - half + 8 * k, i = 0; dx < x + half - 6 * k; dx += 6 * k, i++) if (i % 3 === 1) ctx.fillRect(dx, y + h, 3 * k, 3 * k);
            ctx.fillStyle = 'rgb(120, 240, 160)';
            discs(ctx, [[x + half - 5 * k, y + h * 0.5, 1.3 * k]]);
        }
        return;
    }
    const half = min(slotW * 0.24, 23 * k), h = 13 * k;
    for (let i = 0; i < p.slots; i++) {
        const x = slotW * (i + 0.5), y = lamp - h;
        cord(x, y);
        ctx.fillStyle = toned(BRASS, 0.8);
        ctx.fillRect(x - 3.5 * k, y - 3 * k, 7 * k, 5 * k);
        ctx.fillStyle = 'rgb(255, 224, 150)'; // The bulb, showing under the rim
        discs(ctx, [[x, lamp - 0.5 * k, 5.5 * k, 0.75]]);
        const enamel = ctx.createLinearGradient(x - half, 0, x + half, 0);
        [[0, 0.95], [0.3, 1.9], [0.6, 1.25], [1, 0.7]].forEach(([t, by]) => enamel.addColorStop(t, toned(DEEP_GREEN, by)));
        ctx.fillStyle = enamel;
        ctx.beginPath();
        ctx.moveTo(x - half, lamp);
        ctx.quadraticCurveTo(x - half * 0.8, y + h * 0.15, x - 4 * k, y);
        ctx.lineTo(x + 4 * k, y);
        ctx.quadraticCurveTo(x + half * 0.8, y + h * 0.15, x + half, lamp);
        ctx.fill();
        ctx.fillStyle = 'rgb(255, 206, 122)';
        ctx.fillRect(x - half, lamp - 1.2 * k, half * 2, 1.8 * k);
    }
}

// One soft round of light, squashed to fit
function softPool(ctx, x, y, rx, ry, colour, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (let t of [0, 0.25, 0.5, 0.75, 1]) g.addColorStop(t, rgbCss(colour, alpha * sq(cos(t * HALF_PI))));
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
}

// Light in the air under each lamp and pooled on the bench. Little of it shows against the window.
function paintLampLight(ctx, p) {
    const { slotW, lamp, feet, k } = p;
    const drop = feet - lamp;
    if (p.led) {
        for (let { x, half } of lampBars(p)) {
            softPool(ctx, x, lamp, half * 1.4, 22 * k, LAMP_LIGHT.led, 0.4);
            softPool(ctx, x, lamp + drop * 0.5, half * 1.7, drop * 0.85, LAMP_LIGHT.led, 0.2);
            softPool(ctx, x, feet - 8 * k, half * 1.75, 34 * k, LAMP_LIGHT.led, 0.42);
        }
    } else for (let i = 0; i < p.slots; i++) {
        const x = slotW * (i + 0.5);
        softPool(ctx, x, lamp + k, min(slotW * 0.5, 46 * k), 20 * k, LAMP_LIGHT.shade, 0.6);
        softPool(ctx, x, lamp + drop * 0.45, min(slotW * 0.52, 92 * k), drop * 0.72, LAMP_LIGHT.shade, 0.26);
        softPool(ctx, x, feet - 4 * k, min(slotW * 0.56, 84 * k), 17 * k, LAMP_LIGHT.shade, 0.6);
    }
    const { x, y, w, h } = p.window;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(x, y, w, h);
    ctx.globalCompositeOperation = 'source-over';
}

// The same light where it falls on the plants, laid over them
function paintCanopyLight(ctx, p) {
    const { slotW, lamp, feet } = p;
    const y = lamp + (feet - lamp) * 0.3, ry = (feet - lamp) * 0.75;
    if (p.led) for (let { x, half } of lampBars(p)) softPool(ctx, x, y, half * 1.8, ry, LAMP_LIGHT.led, 0.55);
    else for (let i = 0; i < p.slots; i++) softPool(ctx, slotW * (i + 0.5), y, slotW * 0.55, ry, LAMP_LIGHT.shade, 0.5);
}

// The room at this hour, with a clear window. Daylight moves slowly, so it is put together again
// about four times a second from parts that are painted once, and copied whole in between.
const ROOM_STEPS = 100; // In a day
function paintRoom(ctx, p, sky) {
    const scale = pixelDensity();
    const { x, y, w, h } = p.window;
    const key = workshopKey(p);
    const part = (name, layerKey, paint) => {
        const art = landCanvas(name, layerKey, width, p.h, paint);
        ctx.drawImage(art, 0, 0, art.width / scale, art.height / scale);
    };
    part('workshop', key, c => paintWorkshop(c, p));
    if (p.reservoir) paintWatering(ctx, p);

    // What comes in at the window: bright by day, warm at either end of it, and a little from the moon.
    // The far side of the glass keeps its own light.
    const day = smooth01((sky.height + 0.3) / 0.75);
    ctx.beginPath();
    ctx.rect(0, 0, width, p.h);
    ctx.rect(x, y, w, h);
    ctx.fillStyle = rgbCss([8, 9, 26], 0.46 * (1 - day));
    ctx.fill('evenodd');
    ctx.globalCompositeOperation = 'screen';
    const slant = -(sky.height > 0 ? sky.sunX : sky.moonX) * w * 0.25;
    softPool(ctx, x + w / 2 + slant * 0.4, y + h * 0.6, w * 1.05, h * 1.15, sky.light.map((v, i) => (v + sky.low[i]) / 2), 0.1 + 0.2 * day);
    softPool(ctx, x + w / 2 + slant, p.bench + 9 * p.k, w * 0.75, 18 * p.k, sky.light, 0.06 + 0.24 * day);

    const lamps = [key, p.led].join();
    ctx.globalAlpha = 1 - 0.3 * day; // The lamps stand out more as the day goes
    part('lampLight', lamps, c => paintLampLight(c, p));
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    part('lamps', lamps, c => paintLamps(c, p));
}

function drawWorkshop() {
    const p = workshopPlan();
    const sky = skyState();
    drawWindowView(p);
    const hour = [floor(dayNightCycle / TWO_PI * ROOM_STEPS), reducedMotion.matches].join();
    drawLandLayer('room', [workshopKey(p), p.led, p.reservoir, p.drip, p.water, hour].join(), 0, p.h, c => paintRoom(c, p, sky));
    drawBarnLife(p, sky);
}

// === BARN LIFE ===
// The barn cat, a mouse it never catches, and what else moves in the barn: the ventilation fan, a
// plant tag, dust in the lamplight and rain on the window. It is all scenery. Nothing here is saved,
// can be pressed, touches a plant or draws from random(), and it stands still whenever the game does.
// Animals keep to the top of the seed drawers and the strip at the foot of them, behind every tray.
const newBarnLife = () => ({
    time: 0, // Seconds of it seen so far
    rain: 0, // 0..1, on the window
    cat: { act: 'nap', t: 0, secs: 34, u: 0, up: true, face: 1, queue: [] },
    mouse: null,
    seen: 0, // Where the mouse was last
    next: 14, // Seconds to the next one
    last: null
});
let barnLife = newBarnLife();
let barnRoll = Math.random; // Not random(), which the simulation draws from
const between = (low, high) => low + (high - low) * barnRoll();

const CAT_PACE = { walk: 34, trot: 78 }; // In layout units a second
const MOUSE_PACE = 165;
const BARN_RAIN = 0.15; // Share of days, as outdoors

// Where things are for this layout. The cat's shelf is the top of the drawers at the bench's free
// end, or one on the wall left of the window. u runs 0..1 along the drawer tops, from left to right.
function barnPlaces(p) {
    const { k, area, w, drawers, drawerH, beamFoot, beam, window: win } = p;
    const post = 11 * k;
    const rail = beamFoot + max(9 * k, (win.y - beamFoot) * 0.6);
    const size = k * constrain((drawers - beamFoot) / (105 * k), 0.72, 1.2); // Of the animals
    const at = u => lerp(20 * k, area - 24 * k, u);
    const places = { post, rail, size, at, floor: drawers + k, foot: p.bench + 6 * k, reach: area - 44 * k };
    if (area < w) {
        const x1 = area + post, x2 = w - post - 4 * k;
        const stack = max(1, min(3, floor((drawers - rail) * 0.45 / drawerH)));
        const top = drawers - drawerH * stack - 3 * k;
        const r = min(21 * k, (top - 24 * k - beamFoot) * 0.42);
        return { ...places, x1, x2, stack, shelf: { x: x2 - 27 * size, y: top }, edge: 0.96,
            fan: r > 7 * k ? { x: x2 - r - 3 * k, y: beamFoot + r + 8 * k, r } : null, tag: { x: x1 + 13 * k, y: rail + 3 * k } };
    }
    const left = post + 4 * k, right = win.x - 13 * k;
    const y = drawers - 62 * size;
    const r = min(27 * k, beam * 0.24);
    return { ...places, shelf: { x: (left + right) / 2, y, left, right }, edge: constrain(((left + right) / 2 + 16 * k) / area, 0, 1),
        fan: r > 9 * k ? { x: area / 2, y: beam * 0.52, r } : null, tag: { x: right - 6 * k, y: y + 4 * k } };
}

// The mouse's two holes, between trays
const mouseHoles = p => [1, max(2, p.slots - 1)].map(i => i / p.slots);

// --- What they do ---
// Places near the plants to sit: the gaps between them
const catSpots = p => Array.from({ length: max(1, p.slots - 1) }, (_, i) => (i + 1) / p.slots);

function catNext(p, places) {
    const { cat } = barnLife;
    if (!cat.queue.length) {
        const spots = catSpots(p).filter(u => abs(u - cat.u) > 0.1);
        const spot = spots[floor(barnRoll() * spots.length)] ?? 0.5;
        if (cat.up) cat.queue = [{ act: 'perk', secs: 1.6 }, { act: 'leap', secs: 0.6 }, { act: 'walk', to: spot }, { act: 'sit', secs: between(14, 24) }];
        else if (barnRoll() < 0.4) cat.queue = [{ act: 'walk', to: spot }, { act: 'sit', secs: between(14, 24) }];
        else cat.queue = [{ act: 'walk', to: places.edge }, { act: 'leap', secs: 0.65 }, { act: 'nap', secs: between(30, 55) }];
    }
    const step = cat.queue.shift();
    Object.assign(cat, { to: null, secs: 0 }, step, { t: 0 });
    if (cat.act === 'leap') {
        cat.face = (cat.up ? 1 : -1) * (places.shelf.x > places.at(places.edge) ? -1 : 1);
        if (!cat.up) cat.u = places.edge;
    }
    if (cat.act === 'chase' && barnRoll() < 0.7) playBarnCue('paws');
    if (cat.act === 'nap' && barnRoll() < 0.4) playBarnCue('purr');
}

function moveCat(dt, p, places) {
    const { cat, mouse } = barnLife;
    cat.t += dt;
    if (mouse && ['perk', 'watch'].includes(cat.act)) cat.face = places.at(mouse.u) > catPlace(places).x ? 1 : -1;
    if (cat.act === 'walk' || cat.act === 'chase') {
        const chasing = cat.act === 'chase';
        // It stays a little behind while the mouse is out, and then goes to see where it went
        const to = !chasing ? cat.to : mouse ? mouse.u - Math.sign(mouse.u - cat.u) * 50 * places.size / places.reach : barnLife.seen;
        const far = to - cat.u, step = CAT_PACE[chasing ? 'trot' : 'walk'] * places.size * dt / places.reach;
        cat.moving = abs(far) > step;
        if (cat.moving) {
            cat.u += Math.sign(far) * step;
            cat.face = Math.sign(far);
            return;
        }
        if (!chasing) cat.u = to;
        if (chasing && mouse) {
            cat.face = mouse.u > cat.u ? 1 : -1;
            return;
        }
    } else if (cat.t < cat.secs) return;
    if (cat.act === 'leap') {
        cat.up = !cat.up;
        cat.u = places.edge;
    }
    catNext(p, places);
}

// One visit. chase: the cat goes after it. peek: it only looks. sneak: it sleeps through it.
function startMouse(p, places) {
    const { cat } = barnLife;
    const kinds = ['chase', 'chase', 'peek', ...(cat.act === 'nap' ? ['sneak'] : [])].filter(kind => kind !== barnLife.last || kind === 'chase');
    const kind = kinds[floor(barnRoll() * kinds.length)];
    const low = barnRoll() < 0.45; // Along the foot of the drawers from hole to hole, or over the top of them
    const from = cat.up ? places.edge : cat.u;
    const way = from > 0.5 ? -1 : 1; // Away from the cat
    let route;
    if (low) {
        const holes = mouseHoles(p);
        if (way < 0) holes.reverse();
        route = [holes[0], lerp(holes[0], holes[1], between(0.4, 0.6)), holes[1]];
    } else {
        const start = constrain(from + way * between(0.24, 0.32), 0.08, 0.92);
        const end = way > 0 ? between(0.88, 0.97) : between(0.03, 0.12);
        route = [start, lerp(start, end, between(0.4, 0.6)), end];
    }
    barnLife.last = kind;
    barnLife.mouse = {
        low, u: route[0], face: way, act: 'rise', t: 0, secs: 0.35,
        queue: [{ act: 'pause', secs: between(0.9, 1.3) }, { act: 'dash', to: route[1] }, { act: 'pause', secs: between(1, 1.6) }, { act: 'dash', to: route[2] }, { act: 'hide', secs: 0.3 }]
    };
    if (barnRoll() < 0.7) playBarnCue('rustle');
    if (kind === 'sneak') return;
    const chase = kind === 'chase';
    const spots = catSpots(p);
    cat.queue = !chase ? (cat.up ? [{ act: 'nap', secs: between(18, 30) }] : [{ act: 'sit', secs: between(10, 18) }])
        : [...(cat.up ? [{ act: 'leap', secs: 0.6 }] : []), { act: 'chase' }, { act: 'watch', secs: between(1.6, 2.6) },
            { act: 'walk', to: spots[floor(barnRoll() * spots.length)] }, { act: 'sit', secs: between(14, 24) }];
    Object.assign(cat, { act: 'perk', t: 0, secs: chase ? 0.9 : 4.2 });
    if (barnRoll() < 0.4) playBarnCue('chirp');
}

function moveMouse(dt, places) {
    const { mouse } = barnLife;
    mouse.t += dt;
    if (mouse.act === 'dash') {
        const far = mouse.to - mouse.u, step = MOUSE_PACE * places.size * dt / places.reach;
        mouse.face = Math.sign(far) || mouse.face;
        if (abs(far) > step) {
            mouse.u += Math.sign(far) * step;
            return;
        }
        mouse.u = mouse.to;
    } else if (mouse.t < mouse.secs) return;
    barnLife.seen = mouse.u;
    if (!mouse.queue.length) {
        barnLife.mouse = null;
        barnLife.next = between(35, 80); // The quiet between visits
        return;
    }
    Object.assign(mouse, mouse.queue.shift(), { t: 0 });
}

// Rain at the window. No weather runs while the player is indoors, so the day decides, and no rain
// falls on a winter view.
const barnRainy = () => seasonIndex() !== 3 && fxNoise(91, today()) < BARN_RAIN;

function updateBarnLife(dt, p, places) {
    const life = barnLife;
    const wet = barnRainy() ? 1 : 0;
    life.rain += constrain(wet - life.rain, -dt / 4, dt / 4);
    if (reducedMotion.matches) return;
    life.time += dt;
    if (life.mouse) moveMouse(dt, places);
    else {
        life.next -= dt;
        // None sets out while the cat is in the air, or while frames run late
        if (life.next <= 0 && life.cat.act !== 'leap' && fxLoad.level < FX_LEVELS) startMouse(p, places);
    }
    moveCat(dt, p, places);
}

// --- How they look ---
const CAT_COAT = { fur: [226, 142, 70], dark: [168, 92, 42], pale: [248, 230, 202], line: [58, 32, 20], collar: [70, 150, 104] };
const CAT_SHAPES = {
    curl: 'M-20 -1C-25 -10 -13 -17 0 -17C14 -17 22 -10 21 -3C20 0 15 0 9 0H-14C-18 0 -19 0 -20 -1Z',
    loaf: 'M-18 0C-22 -9 -14 -16 -3 -16C8 -17 15 -12 15 -4V0Z',
    sit: 'M-13 0C-16 -10 -9 -19 -2 -24C2 -27 9 -25 9 -18C10 -12 9 -5 9 0Z',
    side: 'M-17 -20C-12 -24 6 -23 13 -23C19 -23 19 -12 13 -10C6 -8 -10 -8 -15 -10C-21 -12 -21 -18 -17 -20Z',
    head: 'M-8.5 0C-8.5 -4 -8 -7 -7 -12L-2.8 -8C-1 -8.6 1 -8.6 2.8 -8L7 -12C8 -7 8.5 -4 8.5 0C8.5 4.6 4.4 7 0 7C-4.4 7 -8.5 4.6 -8.5 0Z',
    mouse: 'M-7 0C-9 -5 -3 -8 3 -6.4C7 -5 9.6 -2.4 10 -1C9 0 5 0 -7 0Z',
    mouseUp: 'M-4.5 0C-7 -6 -2 -11 2 -11C5 -11 8.6 -8.6 8.6 -7.6C6.5 -5.5 5.5 -4 5 0Z'
};
const catPath = name => CAT_SHAPES[name] instanceof Path2D ? CAT_SHAPES[name] : (CAT_SHAPES[name] = new Path2D(CAT_SHAPES[name]));

// The cat's feet: { x, y } in the scene
function catPlace(places) {
    const { cat } = barnLife;
    const down = { x: places.at(cat.u), y: places.floor };
    if (cat.act !== 'leap') return cat.up ? places.shelf : down;
    const t = smooth01(cat.t / cat.secs);
    const [from, to] = cat.up ? [places.shelf, { x: places.at(places.edge), y: places.floor }] : [{ x: places.at(places.edge), y: places.floor }, places.shelf];
    return { x: lerp(from.x, to.x, t), y: lerp(from.y, to.y, t) - sin(t * PI) * 13 * places.size };
}

function paintCatHead(ctx, c, x, y, { asleep, tilt = 0, wide = false, ear = 0 }) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.fillStyle = c.fur;
    ctx.fill(catPath('head'));
    ctx.stroke(catPath('head'));
    ctx.fillStyle = c.dark;
    ctx.beginPath(); // Ears, one of which can twitch, and the marks between them
    for (let [side, turn] of [[-1, 0], [1, ear]]) {
        ctx.moveTo(side * 6.3, -9.4 + turn);
        ctx.lineTo(side * 6.7, -5.4);
        ctx.lineTo(side * 3.7, -7);
    }
    for (let mark of [-2, 0, 2]) ctx.rect(mark - 0.5, -7.6, 1, 3.2 - abs(mark) * 0.5);
    ctx.fill();
    ctx.fillStyle = c.pale;
    discs(ctx, [[1.4, 3.4, 4.2, 0.72]]);
    ctx.fillStyle = 'rgb(206, 112, 104)';
    discs(ctx, [[1.6, 1.7, 1.1, 0.75]]);
    if (asleep) {
        ctx.beginPath();
        for (let ex of [-2.6, 5]) {
            ctx.moveTo(ex + 1.8 * cos(0.25), -0.9 + 1.8 * sin(0.25));
            ctx.arc(ex, -0.9, 1.8, 0.25, PI - 0.25);
        }
        ctx.stroke();
    } else {
        ctx.fillStyle = wide ? 'rgb(214, 236, 120)' : 'rgb(186, 212, 104)';
        discs(ctx, [[-2.6, -0.8, wide ? 2.2 : 1.8, 1.05], [5, -0.8, wide ? 2.2 : 1.8, 1.05]]);
        ctx.fillStyle = 'rgb(24, 18, 14)';
        discs(ctx, [[-2.2, -0.8, wide ? 1.4 : 0.8, 1.4], [5.4, -0.8, wide ? 1.4 : 0.8, 1.4]]);
    }
    ctx.restore();
}

// A line of fur with an edge to it: a tail or a leg
function furLine(ctx, c, colour, thick, draw) {
    const thin = ctx.lineWidth;
    for (let [style, wide] of [[c.line, thick + thin * 1.7], [colour, thick]]) {
        ctx.strokeStyle = style;
        ctx.lineWidth = wide;
        ctx.beginPath();
        draw();
        ctx.stroke();
    }
    ctx.strokeStyle = c.line;
    ctx.lineWidth = thin;
}

// Drawn in its own units, about 45 from nose to rump, standing on 0
function paintCat(ctx, c, act, t, time, moving) {
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1.3;
    const body = (shape, stripes) => {
        ctx.fillStyle = c.fur;
        ctx.fill(catPath(shape));
        ctx.strokeStyle = c.dark;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let [x, y, dx, dy] of stripes) {
            ctx.moveTo(x, y);
            ctx.quadraticCurveTo(x + dx + 1.5, y + dy / 2, x + dx, y + dy);
        }
        ctx.stroke();
        ctx.strokeStyle = c.line;
        ctx.lineWidth = 1.3;
        ctx.stroke(catPath(shape));
    };
    const sway = sin(time * 1.7);
    const blink = time % 4.7 < 0.16;
    if (act === 'nap') {
        const breath = 1 + 0.025 * sin(time * 1.5);
        ctx.save();
        ctx.scale(1, breath);
        body('curl', [[-13, -13.5, -1, 6], [-7, -15.5, -1, 7], [-1, -16, -1, 7]]);
        ctx.restore();
        paintCatHead(ctx, c, 11, -7.4, { asleep: true, tilt: 0.22, ear: time % 6.3 < 0.18 ? 1.8 : 0 });
        furLine(ctx, c, c.fur, 4, () => {
            ctx.moveTo(-18, -4);
            ctx.quadraticCurveTo(-13, -1.6, 2 + sway * 0.6, -2.2);
        });
        return;
    }
    if (act === 'perk') {
        furLine(ctx, c, c.fur, 4, () => {
            ctx.moveTo(-15, -3);
            ctx.quadraticCurveTo(-25, -2.4, -25 + sin(time * 9) * 1.5, -10);
        });
        body('loaf', [[-12, -13, -1, 6], [-6, -15, -1, 7], [0, -15.5, -1, 7]]);
        const up = smooth01(t / 0.25);
        paintCatHead(ctx, c, 11, -13 - 7 * up, { wide: true });
        return;
    }
    if (act === 'sit' || act === 'watch') {
        furLine(ctx, c, c.fur, 4, () => {
            ctx.moveTo(-10, -3);
            ctx.quadraticCurveTo(-20, -1, -22 + sway * 1.5, -8 - sway * 2);
        });
        body('sit', [[-10, -11, 5, 2], [-7.5, -16, 5, 2], [-11, -6, 5, 1.5]]);
        ctx.fillStyle = c.pale;
        discs(ctx, [[6, -15, 3.2, 1.7], [4, -1.4, 3, 0.55], [8.6, -1.4, 3, 0.55]]);
        ctx.fillStyle = c.collar;
        ctx.fillRect(-2.5, -24.2, 11.5, 2.4);
        ctx.fillStyle = c.brass;
        discs(ctx, [[5, -21, 1.5]]);
        const down = act === 'watch' ? 0.3 * smooth01(t / 0.3) : 0;
        paintCatHead(ctx, c, 4, -29.5 + down * 6, { asleep: blink && !down, wide: !!down, tilt: down + (act === 'sit' ? 0.07 * sin(time * 0.5) : 0), ear: time % 5.3 < 0.18 ? 1.8 : 0 });
        return;
    }

    // On its feet: walking, trotting, waiting its moment, or in the air
    const leap = act === 'leap', trot = act === 'chase' && moving;
    const step = leap ? 0 : trot ? t * 13 : moving ? t * 7.5 : 0;
    const bob = leap ? 0 : abs(sin(step)) * (trot ? 1.6 : 0.7);
    const leg = (hip, phase, far) => furLine(ctx, c, far ? c.dark : c.fur, 3.8, () => {
        const swing = leap ? (hip > 0 ? 9 : -9) : moving ? sin(step + phase) * (trot ? 8 : 5) : 0;
        const lift = leap ? 4 : moving ? max(0, cos(step + phase)) * (trot ? 4 : 2.4) : 0;
        ctx.moveTo(hip, -12 - bob);
        ctx.quadraticCurveTo(hip + swing * 0.2 - 1.5, -6 - lift, hip + swing, -1.9 - lift);
    });
    if (leap) ctx.rotate(lerp(-0.25, 0.25, t / 0.6));
    furLine(ctx, c, c.fur, 4, () => {
        ctx.moveTo(-16, -17 - bob);
        ctx.bezierCurveTo(-24, -18, -23, -27, -27 + sway * 2, trot ? -28 : -32);
    });
    leg(-11, PI * 0.9, true);
    leg(11, 0.1, true);
    ctx.translate(0, -bob);
    body('side', [[-12, -21, -1, 7], [-6, -22.4, -1, 8], [0, -22.6, -1, 8], [6, -22.6, -1, 7]]);
    ctx.translate(0, bob);
    leg(-13, 0, false);
    leg(9, PI, false);
    ctx.fillStyle = c.collar;
    ctx.fillRect(10.5, -23.5 - bob, 3, 8);
    paintCatHead(ctx, c, 18, -25 - bob, { wide: trot || act === 'chase', asleep: blink && act === 'walk', tilt: 0.08 });
}

function paintMouse(ctx, tone, mouse, time) {
    ctx.lineCap = ctx.lineJoin = 'round';
    const up = mouse.act === 'pause';
    const dash = mouse.act === 'dash';
    const fur = rgbCss([202, 188, 176].map(v => v * tone)), line = rgbCss([56, 42, 38]);
    const pink = rgbCss([224, 160, 152].map(v => v * tone));
    ctx.strokeStyle = pink;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-6, -1.6);
    ctx.quadraticCurveTo(-12, dash ? -3 : 0.4, -18, (dash ? -5 : -3) + sin(time * (dash ? 24 : 3)) * 1.6);
    ctx.stroke();
    if (dash) {
        ctx.strokeStyle = line;
        ctx.beginPath();
        for (let x of [-4, 4]) {
            ctx.moveTo(x, -1.5);
            ctx.lineTo(x + sin(time * 38 + x) * 3.4, 0.3);
        }
        ctx.stroke();
        ctx.translate(0, -abs(sin(time * 19)) * 1.4 - 0.4);
        ctx.scale(1.12, 0.92);
    }
    const shape = catPath(up ? 'mouseUp' : 'mouse');
    ctx.fillStyle = fur;
    ctx.strokeStyle = line;
    ctx.lineWidth = 0.9;
    ctx.fill(shape);
    ctx.stroke(shape);
    const y = up ? -11 : -6.6;
    discs(ctx, [[1.4, y, 2.9]]);
    ctx.stroke();
    ctx.fillStyle = pink;
    discs(ctx, [[1.6, y + 0.1, 1.7], [up ? 8.4 : 9.8, up ? -7.6 + sin(time * 17) * 0.3 : -1.3, 0.9]]);
    ctx.fillStyle = 'rgb(20, 14, 14)';
    discs(ctx, [[up ? 5.2 : 6, up ? -8.6 : -3.6, 0.9]]);
}

function drawAnimals(p, places, tone) {
    const ctx = drawingContext;
    const still = reducedMotion.matches;
    const { cat, mouse, time } = barnLife;
    const animal = (x, y, face, paint) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(places.size * face, places.size);
        paint();
        ctx.restore();
    };
    const shade = (x, y, r) => {
        ctx.fillStyle = 'rgba(8, 5, 4, 0.38)';
        discs(ctx, [[x, y, r * places.size, 0.1]]);
    };
    if (mouse && !still) {
        // It comes up from behind the drawers and drops back there, or uses the holes
        const out = mouse.act === 'rise' ? smooth01(mouse.t / mouse.secs) : mouse.act === 'hide' ? 1 - smooth01(mouse.t / mouse.secs) : 1;
        const x = places.at(mouse.u), y = mouse.low ? places.foot : places.floor;
        ctx.save();
        if (mouse.low) ctx.globalAlpha = out;
        else {
            ctx.beginPath();
            ctx.rect(0, 0, width, y + 0.5);
            ctx.clip();
        }
        if (out === 1) shade(x, y, 9);
        animal(x, y + (mouse.low ? 0 : (1 - out) * 16 * places.size), mouse.face, () => paintMouse(ctx, tone, mouse, time));
        ctx.restore();
    }
    const c = Object.fromEntries(Object.entries({ ...CAT_COAT, brass: BRASS }).map(([name, colour]) => [name, rgbCss(colour.map(v => v * tone))]));
    const { x, y } = still ? places.shelf : catPlace(places);
    if (still || cat.act !== 'leap') shade(x, y, 21);
    if (still) animal(x, y, places.shelf.left === undefined ? -1 : 1, () => paintCat(ctx, c, 'nap', 0, 1, false));
    else animal(x, y, cat.act === 'nap' ? (places.shelf.left === undefined ? -1 : 1) : cat.face, () => paintCat(ctx, c, cat.act, cat.t, time, cat.act === 'walk' || cat.moving));
}

// --- What else moves ---
function drawFan(p, { fan }) {
    if (!fan) return;
    const { x, y, r } = fan;
    const scale = 2;
    const size = ceil(r * scale);
    const blades = landCanvas('fanBlades', '', size, size, ctx => {
        ctx.translate(size / 2, size / 2);
        ctx.scale(size / 2, size / 2);
        for (let i = 0; i < 4; i++) {
            ctx.rotate(HALF_PI);
            ctx.fillStyle = toned(STEEL, i % 2 ? 0.86 : 0.98);
            ctx.beginPath();
            ctx.moveTo(0.1, -0.1);
            ctx.bezierCurveTo(0.35, -0.5, 0.75, -0.5, 0.9, -0.2);
            ctx.bezierCurveTo(0.8, 0.02, 0.4, 0.12, 0.1, 0.1);
            ctx.fill();
        }
        ctx.fillStyle = toned(BRASS, 0.9);
        discs(ctx, [[0, 0, 0.17]]);
    });
    const ctx = drawingContext;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(reducedMotion.matches ? 0.4 : barnLife.time * 1.9 % TWO_PI); // About three seconds a turn
    ctx.drawImage(blades, -r * 0.9, -r * 0.9, r * 1.8, r * 1.8);
    ctx.restore();
    ctx.strokeStyle = 'rgba(20, 22, 22, 0.8)'; // The guard
    ctx.lineWidth = max(1, r * 0.05);
    ctx.beginPath();
    for (let ring of [0.4, 0.7]) {
        ctx.moveTo(x + r * ring, y);
        ctx.arc(x, y, r * ring, 0, TWO_PI);
    }
    ctx.moveTo(x - r * 0.95, y);
    ctx.lineTo(x + r * 0.95, y);
    ctx.stroke();
}

function drawPlantTag(p, { tag }, tone) {
    const { k } = p;
    const ctx = drawingContext;
    const t = barnLife.time;
    ctx.save();
    ctx.translate(tag.x, tag.y);
    ctx.rotate(reducedMotion.matches ? 0 : sin(t * 1.15) * 0.1 + sin(t * 0.47) * 0.07);
    ctx.strokeStyle = rgbCss([206, 184, 140].map(v => v * tone));
    ctx.lineWidth = max(0.8, 0.9 * k);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 8 * k);
    ctx.stroke();
    ctx.fillStyle = rgbCss([232, 214, 172].map(v => v * tone));
    ctx.beginPath();
    [[-3, 7], [3, 7], [6, 11], [6, 27], [-6, 27], [-6, 11]].forEach(([x, y]) => ctx.lineTo(x * k, y * k));
    ctx.fill();
    drawMenuIcon('leaf', 0, 19 * k, 10 * k, [52, 104, 62].map(v => v * tone));
    ctx.restore();
}

// Specks turning over in the light of the lamps. Part of the same budget as the other effects.
function drawDust(p) {
    if (reducedMotion.matches) return;
    const { k, slotW, lamp, feet } = p;
    const ctx = drawingContext;
    const t = barnLife.time;
    const count = floor((min(width, height) < 520 ? 9 : 18) * fxShare());
    ctx.save();
    ctx.fillStyle = rgbCss(LAMP_LIGHT[p.led ? 'led' : 'shade']);
    for (let i = 0; i < count; i++) {
        const n = j => fxNoise(90 + j, i);
        const drift = (n(1) + t * (0.012 + n(2) * 0.014)) % 1;
        const x = slotW * (floor(n(3) * p.slots) + 0.5) + ((n(4) - 0.5) * 0.8 + sin(t * (0.2 + n(5) * 0.2) + i) * 0.12) * slotW;
        ctx.globalAlpha = sin(drift * PI) * (0.35 + 0.3 * sin(t * (0.5 + n(6)) + i * 2));
        discs(ctx, [[x, lerp(lamp + 6 * k, feet - 34 * k, drift), (0.8 + n(7) * 0.8) * k]]);
    }
    ctx.restore();
}

// Called with the window already clipped
function drawWindowRain({ x, y, w, h }, k) {
    const { rain, time } = barnLife;
    if (rain <= 0) return;
    const ctx = drawingContext;
    ctx.fillStyle = `rgba(92, 106, 124, ${0.42 * rain})`;
    ctx.fillRect(x, y, w, h);
    const scale = pixelDensity();
    const beads = landCanvas('windowBeads', k, w, h, c => {
        for (let i = 0; i < 46; i++) {
            const spot = [fxNoise(95, i) * w, fxNoise(96, i) * h, (0.7 + fxNoise(97, i) * 1.1) * k];
            c.fillStyle = 'rgba(226, 240, 252, 0.55)';
            discs(c, [spot]);
        }
    });
    ctx.globalAlpha = rain;
    ctx.drawImage(beads, x, y, beads.width / scale, beads.height / scale);
    if (!reducedMotion.matches) {
        ctx.strokeStyle = 'rgb(214, 232, 248)';
        ctx.lineCap = 'round';
        ctx.lineWidth = max(1, 1.2 * k);
        ctx.globalAlpha = 0.55 * rain;
        ctx.beginPath();
        const count = floor(22 * fxShare());
        for (let i = 0; i < count; i++) { // Falling outside: quick and slanted
            const fall = (time * (1.3 + fxNoise(98, i) * 0.6) + fxNoise(99, i)) % 1.15 - 0.1;
            const dx = x + fxNoise(100, i) * w * 1.1 - fall * w * 0.08, dy = y + fall * h;
            ctx.moveTo(dx, dy);
            ctx.lineTo(dx - 1.6 * k, dy + 11 * k);
        }
        ctx.stroke();
        ctx.globalAlpha = 0.75 * rain;
        for (let i = 0; i < floor(5 * fxShare()); i++) { // And running down the glass
            const run = (time * (0.07 + fxNoise(101, i) * 0.06) + fxNoise(102, i)) % 1;
            const dx = x + w * (0.08 + 0.84 * fxNoise(103, i + floor(time * 0.05))) + sin(run * 19 + i) * 1.4 * k;
            ctx.beginPath();
            ctx.moveTo(dx, y + run * h - 9 * k);
            ctx.lineTo(dx, y + run * h);
            ctx.stroke();
        }
    }
    ctx.globalAlpha = 1;
}

// The still parts, painted with the room
function paintBarnFittings(ctx, p) {
    const { k } = p;
    const { shelf, fan, size } = barnPlaces(p);
    if (shelf.left !== undefined) {
        ctx.fillStyle = 'rgba(12, 7, 4, 0.45)';
        ctx.fillRect(shelf.left + 2 * k, shelf.y + 4 * k, shelf.right - shelf.left, 4 * k);
        for (let x of [shelf.left + 7 * k, shelf.right - 10 * k]) {
            ctx.fillStyle = toned(WOOD.beam, 0.8);
            ctx.beginPath();
            [[0, 3], [4, 3], [4, 8], [0, 15]].forEach(([dx, dy]) => ctx.lineTo(x + dx * k, shelf.y + dy * k));
            ctx.fill();
        }
        ctx.fillStyle = toned(WOOD.beam, 1.35);
        ctx.fillRect(shelf.left, shelf.y, shelf.right - shelf.left, 4.5 * k);
    }
    ctx.fillStyle = toned([112, 62, 66], 1); // A folded blanket for the cat
    ctx.beginPath();
    ctx.roundRect(shelf.x - 23 * size, shelf.y - 1.5 * k, 46 * size, 4.5 * k, 2 * k);
    ctx.fill();
    if (fan) {
        const { x, y, r } = fan;
        ctx.fillStyle = toned(STEEL, 0.55);
        ctx.beginPath();
        ctx.roundRect(x - r * 1.16, y - r * 1.16, r * 2.32, r * 2.32, 3 * k);
        ctx.fill();
        ctx.fillStyle = 'rgb(16, 18, 18)';
        discs(ctx, [[x, y, r]]);
        ctx.strokeStyle = toned(STEEL, 0.9);
        ctx.lineWidth = max(1, r * 0.09);
        ctx.stroke();
    }
    for (let u of mouseHoles(p)) { // Gnawed out of the foot of the drawers
        const x = barnPlaces(p).at(u), foot = p.bench + 2 * k, r = 6.5 * size;
        ctx.fillStyle = toned(WOOD.bench, 0.55);
        ctx.beginPath();
        ctx.arc(x, foot - r * 0.8, r * 1.2, PI, 0);
        ctx.lineTo(x + r * 1.2, foot);
        ctx.lineTo(x - r * 1.2, foot);
        ctx.fill();
        ctx.fillStyle = 'rgb(12, 8, 7)';
        ctx.beginPath();
        ctx.arc(x, foot - r * 0.8, r, PI, 0);
        ctx.lineTo(x + r, foot);
        ctx.lineTo(x - r, foot);
        ctx.fill();
    }
}

function drawBarnLife(p, sky) {
    const places = barnPlaces(p);
    if (!gamePaused && !modal) updateBarnLife(min(deltaTime, 100) / 1000, p, places);
    const tone = 0.74 + 0.26 * smooth01((sky.height + 0.3) / 0.75); // Dimmer by night, but still easy to see
    drawFan(p, places);
    drawPlantTag(p, places, tone);
    drawAnimals(p, places, tone);
    drawDust(p);
}

// The lamps are overhead, so each pot's shadow lies close about its foot
function drawPotShadows() {
    const ctx = drawingContext;
    const shadow = landCanvas('potShadow', '', 64, 64, c => softPool(c, 32, 32, 32, 32, [18, 8, 4], 0.95));
    for (let plant of plants) {
        const size = plant.viewScale;
        const r = min(plant.width, 14 + plant.width * 0.4) * size * 1.7;
        ctx.drawImage(shadow, plant.x - r, plant.y + 21 * size - r * 0.24, r * 2, r * 0.48);
    }
}

function drawCanopyLight(field) {
    const p = workshopPlan();
    const ctx = drawingContext;
    ctx.save();
    ctx.translate(0, field.y);
    ctx.globalCompositeOperation = 'soft-light';
    drawLandLayer('canopyLight', [workshopKey(p), p.led].join(), p.beamFoot, p.feet - 2 * p.k, c => paintCanopyLight(c, p));
    ctx.restore();
}

function drawScenery() {
    if (growLocation === 'indoor') drawWorkshop();
    else drawOutdoorScene();
}

// === FROST+ RULES ===
// Outdoor plants gather exposure while it is frosty, and damage along with it: less for hardier
// strains. A plant harvested with enough exposure and little enough damage is FROST+.
const FROST = {
    exposurePerTick: 0.3, // 54 over one full game day (180 ticks) of frost
    damagePerExposure: 0.5, // Before resistance
    minExposure: 50, // FROST+ needs at least this much exposure...
    maxDamage: 20, // ...and less than this much damage
    warnDamage: 15,
    coverDamage: 0.5, // Share of damage that gets through the frost cover. Exposure is not affected
    warmDamage: 30, // What the Warm button takes off
    warmExposure: 50,
    potencyBonus: 5,
    priceBonus: 5
};

// Share of frost damage a strain shrugs off. Easy strains are the hardiest, but for one with its own.
function frostResistance(strain) {
    return strainDatabase[strain].frost || { easy: 0.8, medium: 0.5 }[strainDatabase[strain].difficulty] || 0.3;
}

// How many times as fast as normal a strain ages, grows and ripens. It still drinks and feeds by the clock.
const growthSpeed = strain => strainDatabase[strain].speed || 1;

// How much faster indoor plants gain height under the better lights. Taller plants yield more; the
// time they take to ripen does not change.
const LIGHT_BOOST = 1.25;

// Every feed counts the same towards health. On top of that each has a job of its own, which it does
// while the plant has at least this much: N in leaf, P at the moment it ripens, K all the time.
const FEED_ROLE = { least: 60, leaf: 1.15, bud: 1.1, tough: 0.75 }; // tough: what is left of new pests and frost
const wellFed = (plant, name) => plant.nutrients[name] >= FEED_ROLE.least;

// Chance of more pests on a plant each tick. The barn keeps some out, but never all.
const PEST_CHANCE = { outdoor: 0.0005, indoor: 0.0003 };

// === BARN WATERING ===
// The reservoir waters indoor plants from its own tank, which the player fills from the water in
// stock. The drip feed gives small steady doses instead, and takes N, P and K from stock. Both give
// what the same units give by hand, and nothing is given that was not there to take.
const WATER_PER_UNIT = 3, FEED_PER_UNIT = 6; // Percent
const RESERVOIR = { holds: 200, below: 60, dose: 10, low: 40 };
const DRIP = { water: 85, feed: 88 }; // Kept at this. Below 90% water, so that no plant is soaked.
const FEEDS = ['nitrogen', 'phosphorus', 'potassium'];

// One tick of it, after the plants have had theirs. It runs only where and when they grow.
function waterBarn() {
    const inv = player.inventory;
    if (!inv.reservoir || growLocation !== 'indoor') return;
    const before = inv.tank;
    const give = (plant, units) => {
        const used = min(units, inv.tank);
        inv.tank -= used;
        plant.water = min(100, plant.water + used * WATER_PER_UNIT);
    };
    for (let plant of plants) {
        if (inv.tank <= 0) break; // Feed goes on in water, so that stops too
        if (!inv.dripFeed) {
            if (plant.water >= RESERVOIR.below) continue;
            const was = plant.water;
            give(plant, RESERVOIR.dose);
            plant.lastWatered = gameTime;
            if (plant === selectedPlant && !recentChange(plant)) showChange(plant, 'water', was, plant.water);
            continue;
        }
        for (let feed of FEEDS) {
            const stock = inv.nutrients[feed];
            if (stock <= 0 || plant.nutrients[feed] >= DRIP.feed) continue;
            const used = min(1, stock);
            inv.nutrients[feed] -= used;
            plant.nutrients[feed] = min(100, plant.nutrients[feed] + used * FEED_PER_UNIT);
            if (inv.nutrients[feed] <= 0) addNotification(`[${feed}] The drip feed is out of ${feed}. Buy more in the store`, 'warning');
        }
        if (plant.water < DRIP.water) give(plant, 1);
    }
    if (before > 0 && inv.tank <= 0) addNotification('[reservoir] The reservoir is empty. Refill it, or water by hand', 'warning', { about: 'reservoir' });
    else if (before >= RESERVOIR.low && inv.tank < RESERVOIR.low) addNotification(`[reservoir] The reservoir is low: ${floor(inv.tank)} of ${RESERVOIR.holds}. Refill it soon`, 'warning', { about: 'reservoir' });
}

// Move water from stock into the tank, as much as there is and as fits. Returns how much.
function fillReservoir() {
    const inv = player.inventory;
    const moved = inv.reservoir ? max(0, min(inv.water, RESERVOIR.holds - inv.tank)) : 0;
    inv.water -= moved;
    inv.tank += moved;
    return moved;
}

// How the watering stands: { level: 'empty' | 'low' | 'fine', out: feeds the drip feed has none of }, or null without a reservoir
function barnWater(inv = player.inventory) {
    if (!inv.reservoir) return null;
    return { level: inv.tank <= 0 ? 'empty' : inv.tank < RESERVOIR.low ? 'low' : 'fine', out: inv.dripFeed ? FEEDS.filter(feed => inv.nutrients[feed] <= 0) : [] };
}

// === LADYBUG GUARD ===
// Once in a while a ladybug settles on a plant in the field. While she stays, no more pests come to
// that plant; those it has already are still the player's to treat. Each calendar day gets one roll, at the
// first tick of it spent in the field, and the dice come from the run and the day, as for the mishaps.
// The plant itself carries the time she leaves (guardUntil, on the game clock), so her stay ends with the plant.
const isGuarded = plant => plant.location === 'outdoor' && plant.guardUntil > gameTime;
const guardLeft = plant => `${(max(1, ceil((plant.guardUntil - gameTime) / DAY_TICKS * 10)) / 10).toFixed(1)}d`;

// Called every tick of the clock outdoors
function updateLadybug() {
    for (let plant of plants) {
        if (!plant.guardUntil || isGuarded(plant)) continue;
        plant.guardUntil = 0;
        ladybugFlight = { plant, leaving: true, at: millis() };
    }
    const state = player.ladybug;
    if (growLocation !== 'outdoor' || gameState !== 'growing' || today() <= state.rolled) return;
    state.rolled = today();
    if (!plants.length) return;
    if (state.rest > 0) {
        state.rest--;
        return;
    }
    if (weather.current === 'frost' || mishapScene) return;
    const dice = textDice(`${runId}:ladybug:${today()}`);
    if (dice() < LADYBUG.chance) ladybugVisit(dice);
}

function ladybugVisit(dice) {
    const targets = plants.filter(plant => plant.location === 'outdoor');
    if (!targets.length || targets.some(isGuarded)) return false;
    const plant = targets[floor(dice() * targets.length)];
    plant.guardUntil = gameTime + LADYBUG.days * DAY_TICKS;
    player.ladybug.rest = LADYBUG.rest;
    ladybugFlight = { plant, leaving: false, at: millis() };
    addNotification(`[ladybug] A ladybug is guarding your ${plant.strain}: no new pests for ${LADYBUG.days} days`, 'success', { about: 'ladybug', plant });
    checkpoint();
    return true;
}

function savedLadybug(from, day) {
    const whole = (value, high) => Number.isFinite(value) ? floor(constrain(value, 0, high)) : null;
    const { rest, rolled } = from !== null && typeof from === 'object' ? from : {}; // Missing in older saves
    return { rest: whole(rest, LADYBUG.rest) ?? LADYBUG.grace, rolled: whole(rolled, day) ?? day };
}

// View only: { plant, leaving, at } while she flies in or out
const LADYBUG_FLIGHT_MS = 2300;
const LADYBUG_CLOSES = 0.3, LADYBUG_OPENS = 0.32; // Shares of it spent on the leaf, seeing to her wings
let ladybugFlight = null;

// One unit square, facing up. open: how far her red wing cases are apart over the pale wings, 0..1.
// wing: where the wings are in their beat, 0..1. step: how far on every other leg is.
function paintLadybug(ctx, open, wing, step) {
    const black = 'rgb(24, 18, 20)', red = 'rgb(222, 38, 30)';
    const body = grow => {
        ctx.beginPath();
        ctx.ellipse(0, 0.06, 0.31 + grow, 0.34 + grow, 0, 0, TWO_PI);
        ctx.ellipse(0, -0.27, 0.17 + grow, 0.13 + grow, 0, 0, TWO_PI);
        ctx.fill();
    };
    if (open < 0.5) {
        ctx.fillStyle = `rgba(255, 250, 232, ${0.85 * (1 - open * 2)})`; // A pale rim, to stand out from any plant
        body(0.07);
    }
    ctx.strokeStyle = black;
    ctx.lineWidth = 0.055;
    ctx.beginPath();
    for (let side of [-1, 1]) {
        [[-0.12, -0.2], [0.06, 0.08], [0.22, 0.36]].forEach(([y, to], i) => { // Drawn in under her in the air
            ctx.moveTo(side * 0.2, y);
            ctx.lineTo(side * lerp(0.43, 0.34, open), to + step * ((i + (side > 0)) % 2 ? 1 : -1));
        });
        ctx.moveTo(side * 0.06, -0.36);
        ctx.lineTo(side * 0.14, -0.47);
    }
    ctx.stroke();
    ctx.fillStyle = black;
    body(0);
    ctx.fillStyle = 'rgb(255, 255, 255)';
    discs(ctx, [[-0.1, -0.29, 0.04], [0.1, -0.29, 0.04]]);
    for (let side of [-1, 1]) {
        ctx.save();
        if (open > 0) {
            ctx.save(); // The wing unfolds from under its case
            ctx.translate(side * 0.1, -0.06);
            ctx.rotate(side * -lerp(0.1, lerp(0.7, 1.35, wing), open));
            ctx.fillStyle = 'rgba(236, 244, 255, 0.78)';
            ctx.strokeStyle = 'rgba(70, 76, 96, 0.55)';
            ctx.lineWidth = 0.02;
            ctx.beginPath();
            ctx.ellipse(0, 0.28 * (0.6 + 0.4 * open), 0.12, 0.34 * (0.6 + 0.4 * open), 0, 0, TWO_PI);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
            ctx.translate(side * 0.07, -0.16);
            ctx.rotate(side * -1.05 * open);
            ctx.translate(side * -0.07, 0.16);
        }
        ctx.fillStyle = red;
        ctx.beginPath(); // One wing case: half the dome
        ctx.moveTo(side * 0.018, -0.19);
        ctx.bezierCurveTo(side * 0.26, -0.2, side * 0.33, 0.02, side * 0.28, 0.18);
        ctx.bezierCurveTo(side * 0.23, 0.34, side * 0.1, 0.38, side * 0.018, 0.38);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        if (side < 0) discs(ctx, [[-0.19, -0.07, 0.04]]);
        ctx.fillStyle = black;
        discs(ctx, [[side * 0.12, -0.05, 0.05], [side * 0.2, 0.11, 0.055], [side * 0.1, 0.25, 0.05]]);
        ctx.restore();
    }
}

// === FARM MISHAPS ===
// Now and then something other than weather or pests goes wrong outdoors. Each day in the field gets one
// roll. What it comes to is settled at once: the plant, the journal and the save change together, and what
// is shown afterwards only tells of it. The dice come from the run and the day, so the same day of the
// same run always rolls the same, however often it is loaded.
// chance: per day, when it can happen at all. least: plants in the field, so a loss never empties it.
const MISHAPS = {
    raid: { chance: 0.004, least: 2 }, // At any hour, after the first harvest and its own rest
    theft: { chance: 0.03, least: 2, night: true },
    animal: { chance: 0.05, least: 1, night: false } // A goat or a deer: one chance between them
};
const DEER_SHARE = 0.5; // Of the animals that come
const BITE = 0.3; // Share of its height a plant loses to the animal, and so of its harvest
const RAID_FINE = { share: 0.05, most: 250 }; // Of the player's cash

// Seedlings are too small to be worth anyone's while
const mishapTargets = kind => plants.length < MISHAPS[kind].least ? []
    : plants.filter(plant => plant.location === 'outdoor' && plant.stage !== 'seedling');

function mishapCan(kind) {
    const { night } = MISHAPS[kind];
    if (night !== undefined && night !== (skyPhase() === 'night')) return false;
    if (kind === 'raid' && (player.mishaps.raidSafe > 0 || !player.completedFirstHarvest)) return false;
    return mishapTargets(kind).length > 0;
}

// Called every tick of the clock. Only time spent watching the field counts: not the store or the Lab.
function updateMishaps() {
    const state = player.mishaps;
    if (growLocation !== 'outdoor' || gameState !== 'growing' || today() <= state.rolled) return;
    state.rolled = today();
    if (!plants.length || (player.story.step !== null && !player.story.replay)) return; // Not during the first tour
    state.raidSafe = max(0, state.raidSafe - 1);
    if (state.safe > 0) {
        state.safe--;
        return;
    }
    if (weather.current === 'frost') return; // One trouble at a time
    const dice = textDice(`${runId}:mishap:${today()}`);
    let roll = dice();
    for (let kind in MISHAPS) {
        if (!mishapCan(kind)) continue;
        roll -= MISHAPS[kind].chance;
        if (roll < 0) return startMishap(kind, dice);
    }
}

// All of it, once: one plant, the player's cash if it is a raid, the journal and the save
// who: 'goat' or 'deer', to choose the animal. Left to the dice in play.
function startMishap(kind, dice, who = null) {
    const targets = mishapTargets(kind);
    if (!targets.length) return false;
    const plant = targets[floor(dice() * targets.length)];
    const { strain } = plant;
    const event = { kind, strain };
    if (kind === 'animal' && (who || (dice() < DEER_SHARE ? 'deer' : 'goat')) === 'deer') event.who = 'deer'; // Older events say nothing, and were goats
    mishapScene = { kind, t: 0, plant, slot: plants.indexOf(plant), was: 1, who: event.who };
    if (kind === 'animal') {
        mishapScene.was = plant.height;
        plant.height = max(20, plant.height * (1 - BITE));
        plant.width = plant.height * 0.4;
        mishapScene.was /= plant.height;
        plant.yield = floor(plant.yield * (1 - BITE)); // Nothing yet, unless it is ripe
        addNotification(event.who === 'deer' ? `[bite] A deer got into the field! She ate part of your ${strain}` : `[bite] A goat got into the field! It ate part of your ${strain}`, 'warning');
    } else {
        plants = plants.filter(other => other !== plant);
        if (selectedPlant === plant) selectedPlant = null;
        plant.selected = false;
        if (isGuarded(plant)) { // She is not going with it
            plant.guardUntil = 0;
            ladybugFlight = { plant, leaving: true, at: millis() };
        }
        labParents = labParents.map(parent => parent === plant ? null : parent);
        // One seed of it is always left, so the player can plant again whatever they own
        player.inventory.seeds.push({ strain, gender: null, quality: plant.health / 100, ...(plant.frostPlus ? { frostPlus: true } : {}) });
        if (kind === 'theft') addNotification(`[theft] Your ${strain} went missing in the night! One seed was left behind`, 'warning');
        else {
            event.fine = min(RAID_FINE.most, floor(player.money * RAID_FINE.share));
            player.money -= event.fine;
            player.mishaps.raidSafe = RAID_REST;
            addNotification(`[siren] A police raid! They are after your ${strain}`, 'warning');
        }
    }
    player.mishaps.safe = MISHAP_REST;
    logJournal(event);
    if (kind === 'raid') player.mishaps.news = player.journal.log[0];
    checkpoint();
    return true;
}

// What it says in the journal, as a title and what was affected
function mishapStory({ kind, strain, fine, who }) {
    return {
        animal: () => [`[bite] A ${who === 'deer' ? 'deer' : 'goat'} ate some ${strain}`, `One plant ${BITE * 100}% shorter, and its harvest smaller`],
        theft: () => [`[theft] ${strain} went missing`, 'One plant gone overnight. One seed was left behind'],
        raid: () => [`[siren] Police raid took ${strain}`, `One plant${fine ? ` and a ${money(fine)} fine` : ''}. One seed was missed`]
    }[kind]();
}

function savedMishaps(from, day, good) {
    const start = newMishaps();
    if (from === null || typeof from !== 'object') return { ...start, safe: MISHAP_REST, rolled: day }; // A save from before them
    const whole = (value, fallback, high) => Number.isFinite(value) ? floor(constrain(value, 0, high)) : fallback;
    const news = good(from.news) && from.news.kind === 'raid' ? { kind: 'raid', strain: from.news.strain, day: from.news.day, fine: from.news.fine } : null;
    return { safe: whole(from.safe, start.safe, MISHAP_GRACE), raidSafe: whole(from.raidSafe, start.raidSafe, RAID_REST), rolled: whole(from.rolled, day, day), news };
}

// --- How it is shown ---
// { kind, t: seconds, plant, slot: its place in the trays, was: its size before, as a share of now } while one
// plays. Never saved. Everything on show is worked out from t, and nothing here touches the game: what it
// came to was settled before the first frame.
let mishapScene = null;
let raidCard = false; // Whether its card is open, or has just been closed
const MISHAP_SECS = { animal: 6.5, deer: 7.1, theft: 7, raid: 6.5 };
const mishapSecs = () => MISHAP_SECS[mishapScene.who || mishapScene.kind];
// When each part comes, in seconds. near: arrived. still: the moment shown under reduced motion.
const GOAT_BEATS = { near: 1.7, lower: 2.05, bites: [2.5, 3.2], up: 3.75, leave: 4.5, still: 3.3 };
// The doe stands stock still from near to lower, and looks up again before she bounds off
const DEER_BEATS = { near: 2, lower: 2.9, bites: [3.5, 4.2], up: 4.75, leave: 5.5, still: 4.35 };
const THEFT_BEATS = { near: 1.9, crouch: 2.7, lift: 3.1, held: 3.7, leave: 4.1, still: 4 };
const RAID_BEATS = { near: 2.2, out: 2.3, lift: 2.8, held: 3.2, load: 3.5, loaded: 4, leave: 4.5, still: 4.4 };
const RAID_PULSE = 5; // Radians a second: under one turn, so it never flashes
const LEAF_BITS = 6; // To a bite, at most

const beat = (t, from, to) => smooth01((t - from) / (to - from));
const animalBeats = () => mishapScene.who === 'deer' ? DEER_BEATS : GOAT_BEATS;
const mishapTime = () => reducedMotion.matches ? { animal: animalBeats(), theft: THEFT_BEATS, raid: RAID_BEATS }[mishapScene.kind].still : mishapScene.t;

// Called every frame of the growing screen. Once the car has gone, a raid stops the game for a word.
function updateMishapScene() {
    if (gamePaused || modal) return;
    if (mishapScene) {
        mishapScene.t += min(deltaTime, 100) / 1000;
        if (mishapScene.t >= mishapSecs()) mishapScene = null;
        return;
    }
    const { news } = player.mishaps;
    if (!news) return;
    if (raidCard) {
        raidCard = false;
        player.mishaps.news = null;
        checkpoint();
        return;
    }
    raidCard = true;
    openModal({
        title: 'Police raid!', strain: news.strain,
        text: `Officers searched the field, frowned at everything and drove off with your ${news.strain} on the roof. The rest of the field is yours to keep growing.`,
        rows: [['Plants taken', '1'], ['Fine', news.fine ? money(news.fine) : 'none'], ['Left in your pocket', `1 ${news.strain} seed`]],
        cancel: '[play] Keep growing', confirm: '[journal] Journal', run: () => {
            savedGameplayState = 'growing';
            previousGameState = 'paused';
            gamePaused = true;
            journalView = 'activity';
            pageAnchors = {};
            gameState = 'strainList';
        }
    });
    guardRepeats({ all: true }, REPEAT_LIMIT_MS); // It opens by itself, so a press may already be on its way
}

// A plant that was taken keeps its place among the trays while it is shown, 1 to 0, and then the rest close up
function mishapGap() {
    if (!mishapScene || mishapScene.kind === 'animal' || plants.length >= trayCount()) return 0;
    return reducedMotion.matches ? 1 : 1 - beat(mishapScene.t, mishapSecs() - 0.5, mishapSecs());
}

// Those to draw in their trays: the player's, and one about to be carried off
function standingPlants() {
    if (!mishapGap()) return plants;
    const { kind, plant } = mishapScene;
    return mishapTime() < (kind === 'theft' ? THEFT_BEATS : RAID_BEATS).lift + 0.02 ? [...plants, plant] : plants;
}

// The animal's plant is drawn at its old size until it is bitten. Only while draw runs: the plant is not changed.
function showUneaten(draw) {
    const plant = mishapScene && mishapScene.kind === 'animal' ? mishapScene.plant : null;
    if (!plant) return draw();
    const t = mishapTime(), { bites } = animalBeats();
    const eaten = bites.reduce((sum, at) => sum + beat(t, at, at + 0.14) / bites.length, 0);
    const { height, width } = plant;
    const grown = lerp(mishapScene.was, 1, eaten);
    plant.height *= grown;
    plant.width *= grown;
    try {
        draw();
    } finally {
        plant.height = height;
        plant.width = width;
    }
}

const mishapBitten = plant => !!mishapScene && mishapScene.plant === plant && mishapScene.kind === 'animal' && mishapTime() >= animalBeats().bites[0];

// Colours in the manner of the barn's cat: a fur or cloth, its shade, and a dark warm line round it
const GOAT_COAT = { fur: 'rgb(246, 236, 216)', dark: 'rgb(160, 116, 82)', shade: 'rgba(122, 78, 62, 0.3)', line: 'rgb(62, 40, 30)' };
const THIEF_COAT = { fur: 'rgb(122, 112, 150)', dark: 'rgb(84, 76, 108)', shade: 'rgba(34, 26, 62, 0.34)', line: 'rgb(32, 26, 44)', skin: 'rgb(240, 200, 164)' };
const OFFICER_COAT = { fur: 'rgb(70, 104, 164)', dark: 'rgb(48, 70, 116)', shade: 'rgba(18, 24, 66, 0.32)', line: 'rgb(30, 30, 46)', skin: 'rgb(214, 160, 120)' };
const ACTOR_SHAPES = {
    goat: 'M-21 -27C-22 -35 -12 -37 -1 -35C7 -34 15 -38 20 -32C24 -26 20 -18 12 -16C3 -14 -8 -14 -15 -16C-20 -18 -21 -22 -21 -27Z',
    saddle: 'M-16 -38C-5 -38 1 -34 -1 -28C-3 -23 -10 -26 -14 -24C-19 -24 -21 -33 -16 -38Z',
    goatHead: 'M-7 -5C-5 -10 2 -10 5 -6C9 -3 14 0 15 3C16 6 13 8 9 7C5 7 2 7 -1 6C-6 5 -9 0 -7 -5Z',
    coat: 'M-8 -43C-13 -34 -13 -22 -12 -12C-5 -9 6 -9 12 -12C12 -23 12 -35 7 -43C3 -46 -4 -46 -8 -43Z',
    tunic: 'M-8 -43C-11 -36 -10 -26 -10 -18C-4 -16 5 -16 10 -18C10 -27 11 -36 7 -43C3 -46 -4 -46 -8 -43Z',
    car: 'M-42 -13C-43 -22 -40 -25 -33 -26L-25 -27C-21 -37 -17 -41 -9 -41H8C16 -41 21 -36 27 -27C36 -26 42 -23 42 -14C42 -9 41 -7 37 -7H-38C-41 -7 -42 -9 -42 -13Z',
    glass: 'M-20 -27C-17 -34 -14 -37 -8 -37H-2V-27ZM2 -37H8C13 -37 17 -33 20 -27H2Z'
};
const actorPath = name => ACTOR_SHAPES[name] instanceof Path2D ? ACTOR_SHAPES[name] : (ACTOR_SHAPES[name] = new Path2D(ACTOR_SHAPES[name]));

// One outlined shape, in shade below and lit from the side the sun or moon is on, which is lit: -1 or 1
function paintLitShape(ctx, c, name, lit, paint = () => {}) {
    const shape = actorPath(name);
    ctx.fillStyle = c.fur;
    ctx.fill(shape);
    ctx.save();
    ctx.clip(shape);
    paint();
    ctx.fillStyle = c.shade;
    ctx.beginPath();
    ctx.ellipse(-lit * 9, 4, 44, 23, 0, 0, TWO_PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 250, 226, 0.5)';
    ctx.lineWidth = 5;
    ctx.translate(-lit * 1.2, 1.4);
    ctx.globalCompositeOperation = 'soft-light';
    ctx.stroke(shape);
    ctx.restore();
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1.5;
    ctx.stroke(shape);
}

// Facing right, about 60 long, on 0. step: how far it has trotted, in radians. down: how low the head is, 0..1.
function paintGoat(ctx, { step, moving, down, chew, t, lit }) {
    const c = GOAT_COAT;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1.5;
    const bob = moving * abs(sin(step)) * 2.4;
    const leg = (hip, phase, far) => {
        const swing = moving * sin(step + phase) * 8, lift = moving * max(0, cos(step + phase)) * 5;
        furLine(ctx, c, far ? c.dark : c.fur, 4, () => {
            ctx.moveTo(hip, -19 - bob);
            ctx.quadraticCurveTo(hip + swing * 0.1 + 1.5, -9 - lift, hip + swing, -2.5 - lift);
        });
        ctx.fillStyle = c.line; // Hoof
        ctx.fillRect(hip + swing - 2.6, -3.4 - lift, 6, 3.4);
    };
    leg(-12, PI * 0.9, true);
    leg(13, 0.1, true);
    furLine(ctx, c, c.fur, 4, () => { // Tail, up and quick
        ctx.moveTo(-19, -31 - bob);
        ctx.quadraticCurveTo(-25, -33 - bob, -26 + sin(t * 13) * 1.5, -39 - bob);
    });
    ctx.save();
    ctx.translate(0, -bob);
    const hx = lerp(27, 30, down), hy = lerp(-47, -24, down) + chew * 1.2;
    furLine(ctx, c, c.fur, 10, () => {
        ctx.moveTo(14, -28);
        ctx.quadraticCurveTo(21, lerp(-36, -32, down), hx - 2, hy + 1);
    });
    paintLitShape(ctx, c, 'goat', lit, () => {
        ctx.fillStyle = c.dark;
        ctx.fill(actorPath('saddle'));
        discs(ctx, [[8, -19, 5, 0.8]]);
    });
    ctx.strokeStyle = 'rgb(196, 64, 48)'; // Someone's goat: a collar and a bell
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lerp(17, 20, down), lerp(-40, -33, down));
    ctx.lineTo(lerp(25, 22, down), lerp(-35, -24, down));
    ctx.stroke();
    ctx.fillStyle = 'rgb(240, 196, 84)';
    discs(ctx, [[lerp(25, 21, down), lerp(-33, -21, down), 2.4]]);
    ctx.translate(hx, hy); // Head
    ctx.rotate(lerp(0.06, 0.3, down) + chew * 0.05);
    for (let [style, wide] of [[c.line, 4.6], ['rgb(206, 178, 138)', 2.4]]) { // Horns
        ctx.strokeStyle = style;
        ctx.lineWidth = wide;
        ctx.beginPath();
        for (let x of [-3, 1]) {
            ctx.moveTo(x, -7);
            ctx.quadraticCurveTo(x - 1, -16, x - 9, -17);
        }
        ctx.stroke();
    }
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1.4;
    ctx.fillStyle = c.fur;
    ctx.beginPath(); // Beard, and the jaw that chews
    ctx.moveTo(2, 6 + chew);
    ctx.quadraticCurveTo(3, 13 + chew, 5, 15 + chew);
    ctx.quadraticCurveTo(8, 11 + chew, 12, 7 + chew * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fill(actorPath('goatHead'));
    ctx.stroke(actorPath('goatHead'));
    ctx.fillStyle = c.dark;
    ctx.beginPath(); // Ear
    ctx.ellipse(-8, -2, 6.5, 2.8, -0.35 + moving * sin(step) * 0.3 + (t % 1.9 < 0.15 ? 0.5 : 0), 0, TWO_PI);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgb(226, 160, 140)';
    discs(ctx, [[13.4, 2.6, 2, 0.8]]);
    ctx.fillStyle = 'rgb(240, 206, 96)';
    discs(ctx, [[3, -3, 2.3]]);
    ctx.fillStyle = 'rgb(28, 20, 18)';
    ctx.fillRect(1.4, -3.8, 3.4, 1.6);
    ctx.restore();
}

// A leaf in its mouth, from the plant it was at
function paintMouthful(ctx, colour, { down, chew, step, moving }) {
    ctx.save();
    ctx.translate(lerp(41, 42, down), lerp(-42, -15, down) - moving * abs(sin(step)) * 2.4 + chew);
    ctx.fillStyle = colour;
    ctx.strokeStyle = 'rgba(24, 40, 20, 0.7)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let turn of [-0.5, 0.2, 0.9]) {
        ctx.moveTo(-1, 0);
        ctx.ellipse(4 * cos(turn), 4 * sin(turn), 5, 1.7, turn + chew * 0.15, 0, TWO_PI);
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();
}

// Someone on two feet, facing right, on 0, about 62 tall. look: -1 back to 1 ahead. arms: 'body' draws all but
// the near arm, 'arm' just that, so what they hold goes between. reach: 0 at their side to 1 held out.
function paintFigure(ctx, c, part, { step, moving, crouch, look, reach, lit, t }) {
    const thief = c === THIEF_COAT;
    const drop = crouch * 13 + moving * abs(sin(step)) * (thief ? 2.5 : 1.5);
    const lean = crouch * 0.42 + moving * (thief ? 0.14 : 0.04);
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1.5;
    ctx.save();
    const limb = (back, colour) => furLine(ctx, c, colour, 4.6, () => {
        const x = back ? -4 : 3, hand = { x: lerp(x + 3, 17, reach), y: lerp(-22, -25 + crouch * 9, reach) };
        ctx.moveTo(x, -38);
        ctx.quadraticCurveTo(lerp(x - 3, 5, reach), lerp(-29, -24, reach), hand.x, hand.y);
    });
    const glove = (back) => {
        ctx.fillStyle = thief ? c.line : c.skin;
        discs(ctx, [[lerp(back ? -1 : 6, 18, reach), lerp(-21, -25 + crouch * 9, reach), 3]]);
    };
    if (part === 'arm') {
        ctx.translate(0, drop - 18);
        ctx.rotate(lean * 0.5);
        ctx.translate(0, 17);
        limb(false, c.fur);
        glove(false);
        ctx.restore();
        return;
    }
    for (let [side, far] of [[PI, true], [0, false]]) {
        const swing = moving * sin(step + side) * 9 + (1 - moving) * (far ? 5 : -4);
        const lift = moving * max(0, cos(step + side)) * (thief ? 8 : 4);
        furLine(ctx, c, c.dark, 5, () => {
            ctx.moveTo(0, -21 + drop * 0.7);
            ctx.quadraticCurveTo(swing * 0.5 + 4 + crouch * 9, -12 + drop * 0.3 - lift, swing, -3.4 - lift);
        });
        ctx.fillStyle = c.line; // Shoe, toe first if it is meant to be quiet
        ctx.beginPath();
        ctx.ellipse(swing + 2.4, -2.2 - lift, 5.2, 2.4, thief ? moving * 0.3 : 0, 0, TWO_PI);
        ctx.fill();
    }
    ctx.translate(0, drop - 17); // From the hips
    ctx.rotate(lean);
    ctx.translate(0, 17);
    limb(true, c.dark);
    glove(true);
    paintLitShape(ctx, c, thief ? 'coat' : 'tunic', lit, () => {
        ctx.fillStyle = c.dark;
        if (thief) ctx.fillRect(2, -46, 1.4, 40); // Where the coat meets
        else {
            ctx.fillStyle = c.line; // Belt and badge
            ctx.fillRect(-14, -23, 30, 3.4);
            ctx.fillStyle = 'rgb(246, 200, 92)';
            discs(ctx, [[4, -34, 2.3], [1, -21.3, 1.8]]);
        }
    });
    ctx.translate(2, -50);
    ctx.rotate(-lean * 0.7);
    const turn = look * 2.6;
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.6, 7.8, 0, 0, TWO_PI);
    ctx.fill();
    ctx.stroke();
    if (thief) {
        ctx.fillStyle = c.line; // Mask, scarf
        ctx.beginPath();
        ctx.ellipse(turn * 0.7, -1, 6.9, 2.9, 0, 0, TWO_PI);
        ctx.fill();
        ctx.fillStyle = 'rgb(176, 74, 76)';
        ctx.beginPath();
        ctx.roundRect(-7.5, 5, 15, 5, 2.5);
        ctx.fill();
        ctx.stroke();
    }
    const blink = t % 2.3 < 0.12 ? 0.15 : 1.2;
    ctx.fillStyle = thief ? 'rgb(255, 250, 226)' : c.line;
    discs(ctx, [[turn - 2.2, -1, thief ? 1.7 : 1.1, blink], [turn + 2.8, -1, thief ? 1.7 : 1.1, blink]]);
    if (thief) {
        ctx.fillStyle = c.line;
        discs(ctx, [[turn - 2 + look * 0.6, -0.9, 0.8], [turn + 3 + look * 0.6, -0.9, 0.8]]);
    } else {
        ctx.fillRect(turn - 2.6, 2.4, 6.4, 1.8); // Moustache
    }
    ctx.fillStyle = thief ? c.dark : c.fur; // A soft hat, or a cap with its peak
    ctx.beginPath();
    if (thief) {
        ctx.moveTo(-7, -5.5);
        ctx.bezierCurveTo(-8, -17, 6, -18, 7, -6);
        ctx.ellipse(0.5, -5.4, 11.5, 2.5, 0.06, 0, PI);
    } else {
        ctx.moveTo(-8, -4.6);
        ctx.bezierCurveTo(-12, -14, 9, -15, 9, -5);
        ctx.quadraticCurveTo(0, -7, -8, -4.6);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (!thief) {
        ctx.fillStyle = c.line;
        ctx.beginPath();
        ctx.ellipse(turn + 3, -4.8, 6.4, 1.7, 0.1, 0, TWO_PI);
        ctx.fill();
        ctx.fillStyle = 'rgb(246, 200, 92)';
        discs(ctx, [[turn * 0.6, -9, 1.7]]);
    }
    ctx.restore();
}

// A small round patrol car facing right, on 0, about 84 long. roll: how far the wheels have turned. dip: nose down.
function paintPatrolCar(ctx, { roll, dip, moving, braking, lit, t, turn }) {
    const c = { fur: 'rgb(242, 244, 246)', shade: 'rgba(30, 36, 84, 0.26)', line: 'rgb(34, 32, 46)' };
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.save();
    ctx.translate(0, moving * sin(t * 21) * 0.5);
    ctx.rotate(dip * 0.045);
    for (let [x, on, colour] of [[-7, -turn, '255, 84, 74'], [0, turn, '92, 150, 255']]) { // Beacon
        ctx.fillStyle = `rgba(${colour}, ${0.55 + 0.45 * max(0, on)})`;
        ctx.strokeStyle = c.line;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.roundRect(x + 8, -46.5, 7, 6, 2);
        ctx.fill();
        ctx.stroke();
    }
    paintLitShape(ctx, c, 'car', lit, () => {
        ctx.fillStyle = 'rgb(58, 92, 152)'; // Bonnet, boot and sill
        ctx.fillRect(-44, -30, 21, 30);
        ctx.fillRect(24, -30, 21, 30);
        ctx.fillRect(-44, -11.5, 90, 6);
    });
    ctx.fillStyle = 'rgb(146, 196, 214)';
    ctx.fill(actorPath('glass'));
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1.3;
    ctx.stroke(actorPath('glass'));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    for (let x of [-14, 7]) {
        ctx.moveTo(x, -28.5);
        ctx.lineTo(x + 4, -35.5);
        ctx.lineTo(x + 6.5, -35.5);
        ctx.lineTo(x + 2.5, -28.5);
    }
    ctx.fill();
    ctx.beginPath(); // Doors and a handle
    ctx.moveTo(0, -26);
    ctx.lineTo(0, -11);
    ctx.moveTo(4, -22.5);
    ctx.lineTo(8, -22.5);
    ctx.stroke();
    drawMenuIcon('ready', -11, -18.5, 11, [222, 164, 54]);
    ctx.fillStyle = 'rgb(255, 236, 168)';
    discs(ctx, [[38.5, -19, 3, 1.2]]);
    ctx.stroke();
    ctx.fillStyle = braking > 0.1 ? 'rgb(255, 86, 66)' : 'rgb(166, 48, 46)';
    ctx.fillRect(-42.5, -21, 3.4, 5.5);
    ctx.restore();
    for (let x of [-25, 25]) {
        ctx.fillStyle = c.line;
        discs(ctx, [[x, -8, 8.2]]);
        ctx.fillStyle = 'rgb(196, 200, 206)';
        discs(ctx, [[x, -8, 4.4]]);
        ctx.strokeStyle = c.line;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
            const a = roll + i * TWO_PI / 3;
            ctx.moveTo(x, -8);
            ctx.lineTo(x + cos(a) * 4, -8 + sin(a) * 4);
        }
        ctx.stroke();
    }
}

// Where everything in the scene stands, from the tray it is about. face: 1 if they go right.
// They come in by the field's far side, where there is always room, and leave by the near one.
function mishapStage() {
    const p = landPlan(), { field, plantArea } = growingLayout();
    const { plant, slot, kind, who } = mishapScene;
    const size = p.k * constrain(p.mid / (62 * p.k), 0.85, 1.25);
    const tray = plants.includes(plant) ? plant.x : plantArea.x + p.slotW * (min(slot, p.slots - 1) + 0.5);
    const foot = field.y + p.feet - 9 * p.k;
    const pot = min(plant.width, 14 + plant.width * 0.4) * plant.viewScale;
    const near = tray < width / 2 ? -1 : 1;
    const edge = (side, reach) => side < 0 ? -reach : width + reach;
    if (kind === 'animal') {
        const reach = who === 'deer' ? 37 : 42; // From its middle to its mouth
        const gap = (reach - 2) * size + plant.halfWidth() * plant.viewScale * 0.42;
        const room = near < 0 ? tray - gap > 24 * size : tray + gap < width - 24 * size;
        const side = room ? near : -near; // By the near side, if its whole length fits there
        return { size, foot, tray, near, reach, face: -side, stand: tray + side * gap, from: edge(side, 46 * size), to: edge(near, 46 * size) };
    }
    const reach = kind === 'raid' ? 62 * size : 30 * size;
    const stand = tray - near * (pot + (kind === 'raid' ? 62 : 19) * size);
    const start = edge(-near, reach);
    // A thief steps out of the dark, however far off the edge is
    const from = kind === 'raid' || abs(start - stand) < 210 * size ? start : stand - near * 210 * size;
    return { size, foot, tray, near, face: near, stand, from, to: edge(near, reach), pot, faded: from !== start };
}

// The plant itself on its way from its tray, its pot standing at x, y and about tall high when there
function drawCarried(plant, share, x, y, tall, tilt = 0) {
    const scaled = lerp(plant.viewScale, tall / (plant.height + 46), share);
    const from = { x: plant.x, y: plant.y, viewScale: plant.viewScale };
    push();
    translate(lerp(from.x, x, share), lerp(from.y + 26 * from.viewScale, y, share));
    rotate(tilt);
    Object.assign(plant, { x: 0, y: -26 * scaled, viewScale: scaled });
    plant.display(false);
    Object.assign(plant, from);
    pop();
}

function drawActorShadow(ctx, x, foot, r, strength = 0.3) {
    ctx.fillStyle = `rgba(14, 16, 12, ${strength})`;
    discs(ctx, [[x, foot, r, 0.12]]);
}

// In front of the plants, at the bed's edge, and under their labels. Under reduced motion each is one still picture.
function drawMishap() {
    if (!mishapScene) return;
    const ctx = drawingContext;
    const stage = mishapStage();
    const t = mishapTime();
    const lit = (plantLight('outdoor').x < 0 ? -1 : 1) * stage.face;
    ctx.save();
    ({ animal: mishapScene.who === 'deer' ? drawDeerScene : drawGoatScene, theft: drawTheftScene, raid: drawRaidScene })[mishapScene.kind](ctx, stage, t, lit);
    ctx.restore();
}

function drawGoatScene(ctx, { size, foot, tray, near, face, stand, from, to }, t, lit) {
    const { near: arrived, lower, bites, up, leave } = GOAT_BEATS;
    const come = constrain(t / arrived, 0, 1), go = max(0, t - leave) / (MISHAP_SECS.animal - leave);
    const x = go ? lerp(stand, to, pow(go, 1.5)) : lerp(from, stand, 1 - (1 - come) * (1 - come));
    const turning = face === near ? 0 : beat(t, leave - 0.3, leave); // It has to go back the way it came
    const way = face * lerp(1, -1, turning);
    const biting = bites.reduce((most, at) => max(most, 1 - min(1, abs(t - at) / 0.16)), 0);
    const pose = {
        step: abs(x - (go ? stand : from)) / (9 * size), moving: go ? min(1, go * 8) : 1 - beat(t, arrived - 0.35, arrived),
        down: beat(t, lower, bites[0] - 0.05) * (1 - beat(t, up, up + 0.4)) - biting * 0.12,
        chew: t > bites[0] && t < leave + 0.6 ? 0.5 + 0.5 * sin((t - bites[0]) * 15) : 0, t, lit: lit * (turning > 0.5 ? -1 : 1)
    };
    drawActorShadow(ctx, x, foot, 24 * size);
    const { plant } = mishapScene;
    const leaf = rgbCss(mixRgb(plant.leafColor(), [206, 236, 128], 0.4));
    ctx.save();
    ctx.translate(x, foot);
    ctx.scale((abs(way) < 0.15 ? 0.15 * face : way) * size, size);
    if (t > bites[0]) paintMouthful(ctx, leaf, pose);
    paintGoat(ctx, pose);
    ctx.restore();
    drawLeafScraps(ctx, leaf, bites, t, { x: stand + face * 42 * size, y: foot - 17 * size }, foot, size);
}

// Scraps of leaf, from where it bit
function drawLeafScraps(ctx, leaf, bites, t, mouth, foot, size) {
    const bits = ceil(LEAF_BITS * fxShare());
    ctx.fillStyle = leaf;
    ctx.beginPath();
    bites.forEach((at, bite) => {
        const age = t - at;
        if (age < 0 || age > 1.3) return;
        for (let i = 0; i < bits; i++) {
            const n = k => fxNoise(91 + bite, i * 4 + k);
            const fx = mouth.x + (n(0) - 0.5) * 74 * size * min(age, 0.7) + (n(3) - 0.5) * 8 * size;
            const fall = -(34 + n(1) * 46) * age + 130 * age * age;
            const fy = min(foot + n(2) * 5 * size, mouth.y + fall * size);
            const r = min(1, (1.3 - age) * 1.6) * (4 + n(2) * 2.4) * size;
            ctx.moveTo(fx + r, fy);
            ctx.ellipse(fx, fy, r, r * 0.4, n(1) * 6 + age * 4, 0, TWO_PI);
        }
    });
    ctx.fill();
}

// The doe, from two pictures of her: alert and grazing. Both stand on the same feet, in a square of 512.
const DOE = { scale: 0.172, x: 225, foot: 475, ears: 96, hip: 290, tilt: 120 };
let doeArt = null; // { alert, grazing }, once loaded

// Facing right, on 0. down: 0 head up, 1 at the plant. ears: 1 up, 0 laid back. stride: how far her legs are
// apart, -1 to 1, with the hind and the fore pair against each other, as in a bound.
function paintDoe(ctx, { down, ears, stride, chew }) {
    const grazing = down >= 0.5;
    const art = doeArt[grazing ? 'grazing' : 'alert'];
    const S = 512, { x: cx, foot, hip, tilt } = DOE;
    ctx.save();
    ctx.scale(DOE.scale, DOE.scale);
    ctx.translate(-cx, -foot);
    ctx.imageSmoothingQuality = 'high';
    // Her neck follows her head: columns in front of the shoulder slide down from the one picture, or up from the other
    const neck = grazing ? { from: 262, drop: -(112 + 180 * (1 - down) * 2 - chew * 30) } : { from: 318, drop: down * 2 * 150 };
    const slide = x => x < neck.from ? 0 : neck.drop * pow((x - neck.from) / (S - 50 - neck.from), 1.15);
    const strip = (x, y, w, h, dx, dy) => ctx.drawImage(art, x, y, w, h, x + dx, y + dy, w + 0.8, h + 0.8);
    // Body: as it is behind the shoulder, then in columns
    const step = neck.drop ? 6 : S;
    const earBack = grazing ? 0 : (1 - ears) * 34;
    const head = x => {
        if (!earBack) return strip(x, 0, step, hip, 0, slide(x));
        strip(x, DOE.ears, step, hip - DOE.ears, 0, slide(x));
    };
    strip(0, 0, neck.from, hip, 0, 0);
    if (neck.drop) for (let x = neck.from; x < S; x += step) head(x);
    else strip(neck.from, earBack ? DOE.ears : 0, S - neck.from, hip - (earBack ? DOE.ears : 0), 0, 0);
    if (earBack) for (let y = 0; y < DOE.ears; y += 4) strip(neck.from, y, S - neck.from, 4, -earBack * (1 - y / DOE.ears), slide(380) + (DOE.ears - y) * 0.25 * (1 - ears));
    // Legs: rows that slide further the lower they are. Her head hangs in front of the fore pair.
    const half = 250, front = grazing ? 372 : S;
    for (let y = hip; y < S; y += 5) {
        const swing = tilt * stride * pow((y - hip) / (foot - hip), 1.2), lift = -abs(stride) * 0.16 * (y - hip);
        strip(0, y, half, 5, -swing, lift);
        strip(half, y, front - half, 5, swing, lift);
    }
    if (grazing) for (let x = front; x < S; x += 6) strip(x, hip, 6, S - hip, 0, slide(x));
    ctx.restore();
}

function drawDeerScene(ctx, { size, foot, near, reach, face, stand, from, to }, t) {
    if (!doeArt) return; // The plant, its tag and the message still tell of it
    const { near: arrived, lower, bites, up, leave } = DEER_BEATS;
    const come = constrain(t / arrived, 0, 1), go = constrain((t - leave) / (MISHAP_SECS.deer - leave), 0, 1);
    const x = go ? lerp(stand, to, pow(go, 1.35)) : lerp(from, stand, 1 - pow(1 - come, 1.7));
    const turning = face === near ? 0 : beat(t, leave - 0.25, leave);
    const way = face * lerp(1, -1, turning);
    const walking = come < 1 ? 1 - beat(t, arrived - 0.3, arrived) : 0;
    const pace = abs(x - from) / (15 * size);
    // Away in long leaps: gathered on the ground, stretched in the air
    const leap = go ? abs(x - stand) / (74 * size) : 0, air = go ? abs(sin(leap * PI)) : 0;
    const wary = t > arrived && t < lower; // Only an ear moves
    const flick = wary ? max(0, sin((t - arrived - 0.35) * 16)) * (t > arrived + 0.35 && t < arrived + 0.55 ? 0.5 : 0) : 0;
    const biting = bites.reduce((most, at) => max(most, 1 - min(1, abs(t - at) / 0.17)), 0);
    const down = beat(t, lower, lower + 0.45) * (1 - beat(t, up, up + 0.3));
    drawActorShadow(ctx, x, foot, (27 - air * 7) * size, 0.3 - air * 0.14);
    const leaf = rgbCss(mixRgb(mishapScene.plant.leafColor(), [206, 236, 128], 0.4));
    ctx.save();
    ctx.translate(x, foot - (air * 27 + walking * abs(sin(pace)) * 1.6) * size);
    ctx.scale((abs(way) < 0.15 ? 0.15 * face : way) * size, size);
    ctx.rotate(go ? -cos(leap * PI) * 0.16 * (sin(leap * PI) < 0 ? -1 : 1) : 0);
    paintDoe(ctx, {
        down: constrain(down, 0, 1), chew: biting + (t > bites[0] && t < up ? 0.25 * sin(t * 13) : 0),
        ears: 1 - walking * 0.75 - flick - (go ? min(1, go * 6) : 0),
        stride: go ? cos(leap * TWO_PI + PI) * -min(1, go * 8) : walking * sin(pace) * 0.28
    });
    ctx.restore();
    drawLeafScraps(ctx, leaf, bites, t, { x: stand + face * reach * size, y: foot - 23 * size }, foot, size);
}

function drawTheftScene(ctx, { size, foot, tray, face, stand, from, to, faded, pot }, t, lit) {
    const { near, crouch, lift, held, leave } = THEFT_BEATS;
    const go = max(0, t - leave) / (MISHAP_SECS.theft - leave), come = min(1, t / near);
    const x = go ? lerp(stand, to, pow(go, 1.25)) : lerp(from, stand, 1 - pow(1 - come, 1.6));
    const share = t > lift + 0.02 ? beat(t, lift, held) : 0;
    const pose = {
        step: abs(x - (go ? stand : from)) / (8.5 * size), moving: go ? min(1, go * 8) : 1 - beat(t, near - 0.3, near),
        crouch: beat(t, crouch, lift) * (1 - beat(t, lift, held - 0.1)),
        // Over the shoulder, ahead, and once more with the pot in hand
        look: 1 - 2 * beat(t, near - 0.1, near + 0.2) * (1 - beat(t, crouch - 0.25, crouch)) - 2 * beat(t, held - 0.1, held + 0.1) * (1 - beat(t, leave, leave + 0.3)),
        reach: beat(t, crouch, lift), t, lit
    };
    const seen = faded ? smooth01(t / 0.7) : 1;
    drawActorShadow(ctx, x, foot, 20 * size, 0.34 * seen);
    drawBarePatch(ctx, tray, foot, pot, size, share);
    ctx.fillStyle = 'rgba(16, 18, 22, 0.42)'; // Footprints, all that is left
    ctx.beginPath();
    const stride = 13 * size, steps = floor(abs(x - from) / stride);
    for (let i = max(0, steps - 24); i < steps; i++) {
        const fx = from + face * i * stride, fy = foot + (i % 2 ? 3 : -1) * size;
        ctx.moveTo(fx + 3 * size, fy);
        ctx.ellipse(fx, fy, 3 * size, 1.3 * size, 0, 0, TWO_PI);
    }
    ctx.fill();
    const figure = part => {
        ctx.save();
        ctx.globalAlpha *= seen;
        ctx.translate(x, foot);
        ctx.scale(face * size, size);
        paintFigure(ctx, THIEF_COAT, part, pose);
        ctx.restore();
    };
    figure('body');
    const bob = pose.moving * abs(sin(pose.step)) * 2;
    if (share) drawCarried(mishapScene.plant, share, x + face * 19 * size, foot - (21 - pose.crouch * 9 - bob) * size, 46 * size, face * pose.moving * sin(pose.step) * 0.04);
    figure('arm');
}

// Where the pot stood
function drawBarePatch(ctx, tray, foot, pot, size, share) {
    if (share) {
        ctx.fillStyle = `rgba(24, 12, 8, ${0.34 * share * mishapGap()})`;
        discs(ctx, [[tray, foot + 3 * size, pot * 0.95, 0.2]]);
    }
}

// How the car is at t: also what its light goes by
function raidCar({ size, stand, from, to }, t) {
    const { near, leave } = RAID_BEATS;
    const go = max(0, t - leave) / (MISHAP_SECS.raid - leave), come = constrain(t / near, 0, 1);
    const x = go ? lerp(stand, to, go * go) : lerp(from, stand, 1 - pow(1 - come, 2));
    const stop = t - near;
    return {
        x, roll: abs(x - from) / (8.2 * size), moving: go ? min(1, go * 6) : 1 - beat(t, near - 0.3, near),
        braking: beat(t, near - 0.9, near - 0.6) * (1 - beat(t, near + 0.1, near + 0.3)),
        // The nose goes down as it stops, then it rocks back, and sits down at the tail to pull away
        dip: stop < 0 ? beat(t, near - 0.9, near) : cos(stop * 11) * exp(-stop * 5) - sin(constrain((t - leave) / 0.8, 0, 1) * PI),
        turn: reducedMotion.matches ? 0 : sin(t * RAID_PULSE)
    };
}

function drawRaidScene(ctx, stage, t, lit) {
    const { size, foot, tray, face, stand, from, pot } = stage;
    const { near, out, lift, held, load, loaded, leave } = RAID_BEATS;
    const car = raidCar(stage, t);
    const taken = t > lift + 0.02 ? beat(t, lift, held) : 0, up = beat(t, load, loaded);
    const { plant } = mishapScene;
    drawBarePatch(ctx, tray, foot, pot, size, taken);
    drawActorShadow(ctx, car.x, foot, 46 * size);
    // An officer, from behind the car to the tray and back
    const door = stand + face * 4 * size, reach = tray - face * (pot + 15 * size);
    const walk = beat(t, out, lift) * (1 - beat(t, held, load));
    const ox = lerp(door, reach, walk);
    const shown = beat(t, out - 0.15, out + 0.1) * (1 - beat(t, loaded, leave - 0.15));
    const pose = {
        step: abs(ox - door) / (8 * size), moving: (t > out && t < lift - 0.05) || (t > held && t < load) ? 1 : 0,
        crouch: beat(t, lift - 0.15, lift) * (1 - beat(t, lift, held - 0.05)) + (1 - shown) * 1.6, look: 1 - 2 * beat(t, held, held + 0.15),
        reach: max(beat(t, lift - 0.2, lift), 0) * (1 - beat(t, loaded, loaded + 0.15)), t, lit
    };
    const back = beat(t, held, held + 0.15) * 2 - 1; // Which way they face: to the tray, then to the car
    const roof = { x: car.x - face * 9 * size, y: foot - 40.5 * size };
    const hands = { x: ox - face * back * 19 * size, y: foot - 21 * size + pose.crouch * 9 * size };
    const figure = part => {
        ctx.save();
        ctx.translate(ox, foot - 3 * size);
        ctx.scale(-face * (abs(back) < 0.15 ? 0.15 : back) * size, size);
        paintFigure(ctx, OFFICER_COAT, part, pose);
        ctx.restore();
    };
    const carried = () => taken && drawCarried(plant, taken, lerp(hands.x, roof.x, up), lerp(hands.y, roof.y, up) - sin(up * PI) * 14 * size, 42 * size,
        up < 1 ? 0 : face * (car.dip * 0.045 + car.moving * sin(t * 21) * 0.02));
    if (shown) {
        figure('body');
        if (!up) carried();
        figure('arm');
    }
    for (let i = 0; i < 4; i++) { // Dust, as it brakes
        const age = (t - near + 0.55 - i * 0.13) / 0.8;
        if (age <= 0 || age >= 1 || reducedMotion.matches) continue;
        ctx.fillStyle = `rgba(206, 178, 138, ${0.34 * (1 - age)})`;
        discs(ctx, [[stand - face * (30 + i * 9 - age * 8) * size, foot - (2 + age * 7) * size, (4 + age * 7) * size, 0.7]]);
    }
    ctx.save();
    ctx.translate(car.x, foot);
    ctx.scale(face * size, size);
    paintPatrolCar(ctx, { ...car, lit, t });
    ctx.restore();
    if (up) {
        carried();
        if (up === 1) { // A strap over the pot
            ctx.strokeStyle = 'rgb(62, 46, 40)';
            ctx.lineWidth = 1.6 * size;
            ctx.beginPath();
            ctx.moveTo(roof.x - 11 * size, roof.y + 1);
            ctx.quadraticCurveTo(roof.x, roof.y - 13 * size, roof.x + 11 * size, roof.y + 1);
            ctx.stroke();
        }
    }
}

// Light that goes with it, over the scene: the car's beacon, on what is close by. It turns, and never flashes.
function drawMishapLight(field) {
    if (!mishapScene || mishapScene.kind !== 'raid') return;
    const ctx = drawingContext;
    const stage = mishapStage(), { size, foot, face } = stage;
    const { x, turn } = raidCar(stage, mishapTime());
    const dark = 0.36 + 0.14 * (1 - smooth01(skyState().height / 0.5));
    ctx.save();
    ctx.beginPath();
    ctx.rect(field.x, field.y, field.w, field.h);
    ctx.clip();
    ctx.globalCompositeOperation = 'screen';
    for (let [side, colour] of [[-1, [255, 66, 58]], [1, [74, 124, 255]]]) {
        const power = dark * (0.5 + 0.5 * side * turn);
        // About the beacon, then the patch of ground it sweeps
        for (let [cx, cy, r, flat] of [[x + face * (8 + side * 3.5) * size, foot - 43 * size, 46 * size, 1], [x + (side * 34 + turn * 30) * size, foot + 2 * size, 52 * size, 0.26]]) {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.scale(1, flat);
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
            g.addColorStop(0, rgbCss(colour, power));
            g.addColorStop(1, rgbCss(colour, 0));
            ctx.fillStyle = g;
            ctx.fillRect(-r, -r, r * 2, r * 2);
            ctx.restore();
        }
    }
    ctx.restore();
}

// === METEOR ===
// Once in a great while, a meteor comes down beyond the fence. Each night spent in the field gets one roll,
// and the dice come from the run and the night, as for the mishaps, so a reload never rolls otherwise. After
// it has landed there are no more rolls in that run. In Story it is not left to dice: it comes the night
// after Sunny has asked about the cow pasture, see the meteor-night scene. From there on all is the same. The landing is saved at once, and waits in the field and
// in the journal until the player goes to look. That gives the strain and one seed, together and once.
const meteorWaits = (owner = player) => owner.meteor.landed !== null && owner.meteor.claimed === null;

// Called every tick of the clock outdoors
function updateMeteor() {
    if (player.story.mode === 'story') return;
    const state = player.meteor;
    const night = floor(dayNightCycle / TWO_PI);
    if (state.landed !== null || night <= state.rolled || growLocation !== 'outdoor' || gameState !== 'growing' || skyPhase() !== 'night') return;
    if (mishapScene || (player.story.step !== null && !player.story.replay)) return; // Later this night, or after the first tour
    state.rolled = night;
    if (textDice(`${runId}:meteor:${night}`)() < METEOR.chance) landMeteor();
}

// shown: a scene has shown it fall already, so the field only has what comes after
function landMeteor(shown = false) {
    if (player.meteor.landed !== null) return false;
    player.meteor.landed = today();
    if (!talked('meteor-night')) player.story.seen.push('meteor-night'); // Whoever saw it fall has the scene to look back on
    meteorScene = shown && growLocation !== 'outdoor' ? null : { t: shown ? METEOR_BEATS.hit : 0 };
    logJournal({ kind: 'landing', strain: METEOR.strain });
    addNotification('[meteor] Something bright came down beyond the fence!', 'success', { about: 'meteor' });
    checkpoint();
    return true;
}

function investigateMeteor() {
    if (!meteorWaits()) return;
    openModal({
        title: 'Beyond the fence', strain: METEOR.strain,
        text: 'The grass is singed in a neat ring around a blue stone, still warm. Right beside it, where there was a seed in the ground, stands a purple sprout with frost on its leaves.',
        rows: [['Secret strain', METEOR.strain], ['Grows', `${growthSpeed(METEOR.strain)}x normal speed`], ['Frost resistance', `${round(frostResistance(METEOR.strain) * 100)}%`], ['To take home', '1 sprouted seed']],
        cancel: '[back] Leave it', confirm: '[seeds] Take it home', cue: 'confirm', focusAfter: 'escape', run: claimMeteor
    });
}

// All of it at once, and only once: the strain, its seed, the journal and the save
function claimMeteor() {
    if (!meteorWaits()) return false;
    const { strain } = METEOR;
    player.meteor.claimed = today();
    if (!player.unlockedStrains.includes(strain)) player.unlockedStrains.push(strain);
    player.inventory.seeds.push({ strain, gender: null, quality: 1 });
    logJournal({ kind: 'meteor', strain });
    reachMilestone('meteor');
    dropNotifications({ about: 'meteor', plant: null });
    addNotification(`[ready] Secret strain found: ${strain}! You have its first sprouted seed`, 'success', { strain });
    recordAchievement(); // Saves the run
    return true;
}

// day, night: of the save. owner: has its strains and journal already.
function savedMeteor(from, day, night, owner) {
    const whole = (value, low, high) => Number.isFinite(value) ? floor(constrain(value, low, high)) : null;
    const { rolled, landed, claimed } = from !== null && typeof from === 'object' ? from : {}; // Missing in older saves
    const state = { rolled: whole(rolled, -1, night) ?? night, landed: whole(landed, 0, day), claimed: whole(claimed, 0, day) };
    const has = owner.unlockedStrains.includes(METEOR.strain); // The strain proves the claim, and the claim the strain
    if (has && state.claimed === null) state.claimed = state.landed ?? day;
    if (state.claimed !== null && state.landed === null) state.landed = state.claimed;
    if (state.claimed !== null && !has) owner.unlockedStrains.push(METEOR.strain);
    return state;
}

// --- How it is shown ---
// View only: { t: seconds } while it falls. The glow stays for as long as the landing is not seen to.
let meteorScene = null;
let meteorArt = null;
const METEOR_BEATS = { hit: 1.5, end: 4.6, still: 0.86 }; // still: how far down it is shown under reduced motion

// Called every frame of the growing screen
function updateMeteorScene() {
    if (gamePaused || modal || !meteorScene) return;
    meteorScene.t += min(deltaTime, 100) / 1000;
    if (meteorScene.t >= METEOR_BEATS.end) meteorScene = null;
}

// Where it lies, in field coordinates: on open ground where the plants leave room, else in a gap between two trays
function craterPlace(p) {
    const free = width - p.centre * 2;
    return { x: free > 100 * p.k ? p.centre * 2 + free * 0.5 : p.slotW * min(2, p.slots - 1), y: p.horizon + p.mid * 0.34, size: constrain(p.mid / 62, 0.8, 1.7) };
}

// 0..1: how far the glow has come up. None before it has landed, or once the player has been there.
function craterGlow() {
    if (!meteorWaits()) return 0;
    return !meteorScene || reducedMotion.matches ? 1 : smooth01((meteorScene.t - METEOR_BEATS.hit) / 0.5);
}

// On the land: the singed ring, the stone, and the sprout that comes up by it
function drawCrater(p) {
    const glow = craterGlow();
    if (!glow) return;
    const ctx = drawingContext;
    const { x, y, size } = craterPlace(p);
    ctx.save();
    ctx.globalAlpha = glow;
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.fillStyle = 'rgb(92, 64, 44)';
    discs(ctx, [[0, 0, 21, 0.34]]);
    ctx.fillStyle = 'rgb(34, 24, 30)';
    discs(ctx, [[0, 0.8, 16, 0.3]]);
    for (let [points, colour] of [[[-8, 1, -6, -8, 1, -12, 8, -7, 7, 2, 0, 4], 'rgb(38, 92, 158)'], [[-6, -8, 1, -12, 2, -4, -3, -1], 'rgb(150, 224, 255)'], [[2, -4, 1, -12, 8, -7], 'rgb(84, 168, 232)'], [[-3, -1, 2, -4, 7, 2, 0, 4], 'rgb(62, 130, 204)']]) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
        ctx.fill();
    }
    const up = !meteorScene || reducedMotion.matches ? 1 : smooth01((meteorScene.t - METEOR_BEATS.hit - 0.8) / 1.6);
    if (up > 0) {
        ctx.translate(-13, 2);
        ctx.scale(up, up);
        ctx.strokeStyle = 'rgb(126, 92, 190)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -12);
        ctx.stroke();
        for (let [y, turn, long] of [[-6, -1.25, 9], [-6, 1.25, 9], [-11, -0.8, 11], [-11, 0.8, 11], [-11, 0, 11]]) {
            ctx.save();
            ctx.translate(0, y);
            ctx.rotate(turn);
            ctx.fillStyle = 'rgb(168, 130, 255)';
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(-3.4, -long * 0.5, 0, -long);
            ctx.quadraticCurveTo(3.4, -long * 0.5, 0, 0);
            ctx.fill();
            ctx.fillStyle = 'rgb(226, 240, 255)'; // Frost at its tip
            discs(ctx, [[0, -long + 0.8, 0.9]]);
            ctx.restore();
        }
    }
    ctx.restore();
}

// Its light, over the night: the meteor on its way, one soft burst where it hits, and then the glow
function drawMeteorLight(field) {
    const glow = growLocation === 'outdoor' ? craterGlow() : 0;
    if (!glow && !meteorScene) return;
    const p = landPlan(), ctx = drawingContext;
    const { x, y, size } = craterPlace(p);
    const still = reducedMotion.matches;
    const shine = (cx, cy, r, flat, colour, power) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, flat);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        for (let at of [0, 0.3, 1]) g.addColorStop(at, rgbCss(colour, power * pow(1 - at, 2)));
        ctx.fillStyle = g;
        ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.restore();
    };
    ctx.save();
    ctx.beginPath();
    ctx.rect(field.x, field.y, field.w, field.h);
    ctx.clip();
    ctx.translate(0, field.y);
    ctx.globalCompositeOperation = 'screen';
    if (glow) {
        const breath = still ? 1 : 0.86 + 0.14 * sin(millis() / 900); // One breath in six seconds
        shine(x, y - 4 * size, 62 * size, 0.62, [70, 170, 255], 0.85 * glow * breath);
        shine(x, y - 30 * size, 70 * size, 1.5, [120, 120, 255], 0.3 * glow * breath);
        shine(x, y - 5 * size, 15 * size, 1, [222, 246, 255], 0.9 * glow);
    }
    if (meteorScene) {
        const { hit } = METEOR_BEATS;
        const t = still ? 0 : meteorScene.t;
        const along = still ? METEOR_BEATS.still : pow(constrain(t / hit, 0, 1), 1.25);
        if (along < 1) {
            const from = { x: max(x - max(width * 0.4, 270 * p.k), -60 * p.k), y: -40 * p.k };
            const mx = lerp(from.x, x, along), my = lerp(from.y, y, along);
            const long = lerp(0.75, 1, along) * constrain(p.horizon * 0.8, 110, 300);
            shine(mx, my, long * 0.75, 1, [255, 176, 92], 0.5);
            if (meteorArt) {
                ctx.globalCompositeOperation = 'source-over';
                ctx.translate(mx, my);
                ctx.rotate(atan2(y - from.y, x - from.x) - 0.74); // The picture falls at this slope
                const s = long / 512;
                ctx.drawImage(meteorArt, -395 * s, -375 * s, 512 * s, 512 * s); // By the stone
            }
        } else {
            const since = t - hit;
            shine(x, y - 10 * size, lerp(60, 190, smooth01(since / 0.6)) * size, 0.8, [255, 214, 160], 0.9 * smooth01(since / 0.16) * pow(1 - min(1, since / 1.5), 2));
            // Embers and earth thrown up, once
            ctx.globalCompositeOperation = 'source-over';
            const count = ceil(18 * fxShare());
            for (let i = 0; i < count; i++) {
                const n = k => fxNoise(140 + k, i), life = 0.8 + n(2) * 0.7;
                if (since > life) continue;
                const up = (70 + n(1) * 90) * since - 120 * since * since;
                ctx.fillStyle = i % 3 ? `rgba(255, ${150 + floor(n(3) * 80)}, 80, ${1 - since / life})` : `rgba(70, 48, 36, ${1 - since / life})`;
                discs(ctx, [[x + (n(0) - 0.5) * 120 * since * size, min(y + 3, y - up * size), (1.4 + n(3) * 1.8) * size]]);
            }
        }
    }
    ctx.restore();
}

// The way to it: over the glow where the field is open, or in the room above the plants
function meteorButton(g) {
    if (!meteorWaits() || growLocation !== 'outdoor' || (meteorScene && (reducedMotion.matches || meteorScene.t < METEOR_BEATS.hit + 0.6))) return null;
    const m = metrics(), p = landPlan(), d = g.details;
    const place = craterPlace(p), w = 148 * m.k, h = m.btn;
    const box = m.portrait ? { x: d.x + (d.w - w) / 2, y: d.y + d.h - h } // In the details' place, over the plants
        : { x: constrain(place.x - w / 2, 4, width - w - 4), y: max(g.field.y + 4, g.field.y + place.y - 30 * place.size - h) };
    const behind = selectedPlant && box.x < d.x + d.w && box.x + w > d.x && box.y < d.y + d.h && box.y + h > d.y;
    return behind ? null : new Button(box.x, box.y, w, h, '[meteor] Investigate', investigateMeteor, 'primary', 'meteor');
}

// === PLANT CLASS ===
function stageAt(strain, age) {
    if (age < 1000) return 'seedling';
    if (age < 3000) return 'vegetative';
    return age < 3000 + strainDatabase[strain].flowering * 3 ? 'flowering' : 'harvest';
}

class Plant {
    constructor(strain, location, x, y) {
        this.strain = strain;
        this.location = location;
        this.x = x;
        this.y = y;
        this.age = 0;
        this.stage = 'seedling'; // seedling, vegetative, flowering, harvest
        this.health = 100;
        this.height = 20;
        this.width = 10;
        this.gender = random() > 0.5 ? 'female' : 'male';
        this.nutrients = { nitrogen: 50, phosphorus: 50, potassium: 50 };
        this.water = 80;
        this.light = 100;
        this.pests = 0;
        this.yield = 0;
        this.potency = strainDatabase[strain].potency;
        this.baseColor = strainDatabase[strain].color;
        this.currentColor = [...this.baseColor];
        this.buds = [];
        this.lastWatered = 0;
        this.lastFed = 0;
        this.selected = false;
        this.frostPlus = false; // Grown from a FROST+ seed
        this.frostExposure = 0; // 0-100
        this.frostDamage = 0; // 0-100
        this.guardUntil = 0; // gameTime when its ladybug leaves
        // View-only, set by layoutPlants and never saved
        this.viewScale = 1;
        this.slotW = 100;
        this.labelH = 44;
    }

    // The game's strain colours are bright tints; a healthy plant wears them over green, while the
    // colours updateColor() sets for a problem show as they are.
    leafColor() {
        const n = this.nutrients;
        const problem = min(n.nitrogen, n.phosphorus, n.potassium) < 30 || this.water > 90 || this.water < 20;
        if (problem) return this.currentColor;
        const k = this.pests > 40 ? 0.7 : 1;
        return strainTones(this.baseColor).leaf.map(v => v * k);
    }

    // Where every part goes, in plant units with the soil at y = 0. It depends only on the plant's
    // own state, so parts hold their places and move only as the plant grows. Nodes fill in from the
    // bottom; each new one starts at nothing and grows out as the plant gets taller.
    shape() {
        const seed = fxSeed(this);
        const data = strainDatabase[this.strain];
        const form = PLANT_FORMS[data.leafShape];
        const noise = i => fxNoise(seed, i) - 0.5;
        const male = this.gender === 'male';
        const h = this.height;
        const reach = this.halfWidth() - 3 - this.width * 0.06; // Sway must stay inside bounds()
        const bushy = this.stage === 'seedling' ? 0 : constrain((this.age - 1000) / 700, 0.3, 1);
        const ripe = this.stage === 'harvest';
        const bloom = ripe ? 1 : this.stage === 'flowering' ? constrain((this.age - 3000) / (data.flowering * 3), 0, 1) : -1;
        const blooming = bloom >= 0;
        const open = max(0, bloom); // Everything eases from vegetative to ripe with this, so no part jumps
        const top = -h * lerp(0.86, 0.66, open); // The main cola ends up standing clear of the leaves
        const leafSize = (6 + h * 0.25) * form.size * lerp(1, 0.88, open);
        const leaflets = bushy ? form.leaflets : 5;
        const leaves = [], shoots = [], flowers = [];

        // angle 0 points the middle leaflet up, PI / 2 to the right. Kept inside the plant's bounds.
        const addLeaf = (x0, y0, x, y, angle, size, extra = {}) => {
            const limit = max(0, reach - size * max(0.8, abs(sin(angle))));
            const highest = -h - 17 + size * max(0.45, cos(angle));
            leaves.push({ x0, y0, x: constrain(x, -limit, limit), y: max(y, highest), angle, size, leaflets, flat: 1, ...extra });
        };

        const count = min(6, 1.9 + h / 42);
        const nodes = [];
        for (let i = 0; i < count; i++) {
            const grown = min(1, count - i);
            const f = pow((i + 1) / (count + 0.6), 0.9);
            const node = { x: (i % 2 ? 1 : -1) * this.width * 0.012, y: top * f };
            nodes.push(node);
            const back = i % 2 === 1; // Leaf pairs turn a quarter at each node, so every other pair is seen end on
            const spread = lerp(form.low, form.high, f) * (male ? 0.86 : 1) * (back ? 0.8 : 1);
            for (let side of [-1, 1]) {
                const vary = noise(i * 9 + side + 3);
                const size = leafSize * (1.08 - 0.42 * f) * grown * (1 + vary * 0.16);
                if (bushy) {
                    const length = reach * spread * 0.62 * bushy * grown * (1 + vary * 0.14);
                    const lift = form.lift + f * 0.35 + 0.2 * open + vary * 0.2;
                    const tip = { x: node.x + side * cos(lift) * length, y: node.y - sin(lift) * length };
                    const mid = { x: lerp(node.x, tip.x, 0.55), y: lerp(node.y, tip.y, 0.42) };
                    shoots.push({ x0: node.x, y0: node.y, mid, tip, weight: this.width * 0.05 * grown });
                    addLeaf(tip.x, tip.y, tip.x + side * size * 0.12, tip.y - size * 0.05,
                        side * lerp(1.05 + 0.2 * (1 - f), 1.9, open), size * 0.8, { node: i, side, shoot: true });
                    if (blooming) flowers.push({ x: tip.x, y: tip.y, tilt: side * 0.16, share: male ? 0.42 : 0.64 - 0.26 * f, rank: 1 - f });
                    if (blooming && (male ? f > 0.3 : f > 0.5)) flowers.push({ x: node.x + side * this.width * 0.07, y: node.y, tilt: side * 0.5, share: male ? 0.38 : 0.36, rank: 2 - f });
                }
                // The big fan leaf at the node, on its own petiole
                const petiole = size * (bushy ? 0.55 : 0.4);
                addLeaf(node.x, node.y, node.x + side * petiole, node.y + petiole * (bushy ? 0.15 : -0.35),
                    side * ((bushy ? 2 : 1.3) - 0.6 * f + vary * 0.2), size, { back, flat: back ? 0.8 : 1, node: i, side });
            }
        }

        const tip = leafSize * 0.62;
        if (!blooming) {
            for (let side of [-1, 1]) addLeaf(0, top, side * tip * 0.1, top, side * 0.75, tip);
            addLeaf(0, top, 0, top, noise(70) * 0.2, tip * 1.05);
        } else if (male) {
            addLeaf(0, top, 0, top, noise(70) * 0.3, tip * 0.8);
            flowers.push({ x: 0, y: top, tilt: 0, share: 0.5, rank: -1 });
        } else {
            for (let side of [-1, 1]) addLeaf(0, top, side * tip * 0.1, top * 0.99, side * 1.5, tip * 1.1);
            flowers.push({ x: 0, y: top * 0.94, tilt: noise(71) * 0.08, share: 1, rank: -1 });
        }

        // Top cola first, then branch tips, then the axils; more buds fill more places
        flowers.sort((a, b) => a.rank - b.rank);
        const shown = male ? flowers.length : 7 + this.budCount();
        const full = h * 0.42 * lerp(0.18, 1, pow(open, 1.2));
        const placed = flowers.slice(0, shown).reverse().map((flower, i) => {
            const size = full * flower.share * (male ? 0.72 : 1);
            return { ...flower, i, size, y: male ? flower.y : max(flower.y, -h - 16 + size * 1.12) };
        });
        return {
            top, nodes, shoots, leaves, bloom,
            seedLeaves: bushy < 1 ? 1 - bushy : 0,
            flowers: placed
        };
    }

    // Saves hold a ripe plant's yield but not its buds, so after loading work out how many there were
    budCount() {
        if (this.buds.length || this.stage !== 'harvest' || !(this.yield > 0)) return this.buds.length;
        return constrain(round(this.yield / (this.height * 0.25)), 4, 16);
    }

    // One tick of flowering: a new bud when the age calls for one
    budAt(age) {
        if (this.gender !== 'female') return;
        const density = strainDatabase[this.strain].budDensity;
        const heavy = density === 'very dense' || density === 'crystalline';
        const most = heavy ? 16 : density === 'dense' ? 12 : density === 'loose' ? 8 : 10; // medium
        const every = heavy ? 80 : density === 'dense' ? 100 : 120; // Dense strains bud faster
        if (this.buds.length >= most || floor(age) % every !== 0) return;
        const size = heavy ? 10 : density === 'dense' ? 8 : 6;
        this.buds.push({
            x: random(-this.width * 0.5, this.width * 0.5),
            y: random(-this.height * 0.8, -this.height * 0.2),
            size: random(size, size + 4),
            crystals: [],
            density
        });
    }

    // Saves once left the buds out, though the yield is counted from them. Grow back what this
    // plant had. A ripe one whose yield is already set keeps it.
    regrowBuds() {
        if (this.stage !== 'flowering' && !(this.stage === 'harvest' && !(this.yield > 0))) return;
        const end = 3000 + strainDatabase[this.strain].flowering * 3;
        for (let age = 3000; age <= this.age && age < end; age += timeSpeed) this.budAt(age);
    }

    update() {
        // Age and growth stage - MUCH slower progression. Flowering builds buds, by the density of the strain
        const speed = growthSpeed(this.strain);
        for (let i = 0; i < speed; i++) {
            if (!tourHolds(this)) this.age += timeSpeed;
            this.stage = stageAt(this.strain, this.age);
            if (this.stage === 'flowering') this.budAt(this.age);
        }

        // Growth - slower and more observable
        if (this.health > 50 && this.stage !== 'harvest') {
            let growthRate = strainDatabase[this.strain].growthRate;
            if (this.stage === 'vegetative') growthRate *= 1.5;
            if (this.stage !== 'flowering' && wellFed(this, 'nitrogen')) growthRate *= FEED_ROLE.leaf;
            if (this.location === 'indoor' && player.inventory.lights.power >= 150) growthRate *= LIGHT_BOOST;
            this.height += growthRate * speed * 0.05 * timeSpeed;
            this.width = this.height * 0.4;
        }

        // Nutrient depletion - much slower
        this.nutrients.nitrogen = max(0, this.nutrients.nitrogen - 0.03 * timeSpeed);
        this.nutrients.phosphorus = max(0, this.nutrients.phosphorus - 0.025 * timeSpeed);
        this.nutrients.potassium = max(0, this.nutrients.potassium - 0.028 * timeSpeed);

        // Water depletion - much slower
        this.water = max(0, this.water - 0.05 * timeSpeed);
        if (this.location === 'outdoor') this.water = max(0, this.water - 0.02 * timeSpeed);

        // Light management
        if (this.location === 'indoor') {
            this.light = player.inventory.lights.power;
        } else {
            this.light = 50 + sin(dayNightCycle) * 50; // Natural day/night
        }

        // Pest increase - much slower, and none while a ladybug is there
        if (random() < PEST_CHANCE[this.location] && !isGuarded(this)) {
            const before = pestBand(this.pests);
            this.pests = min(100, this.pests + random(3, 8) * (wellFed(this, 'potassium') ? FEED_ROLE.tough : 1));
            const band = pestBand(this.pests);
            if (band !== before) { // Found, or a step worse
                addNotification(before ? `[pests] ${band.name} pests on ${this.strain} now: ${pestPercent(this.pests)}`
                    : `[pests] Pests found on ${this.strain}: ${band.name.toLowerCase()}, ${pestPercent(this.pests)}`, 'warning', { about: 'pests', plant: this });
            }
        }

        this.updateFrost();

        // Calculate health
        this.calculateHealth();

        // Update color based on health
        this.updateColor();

        // Calculate yield for harvest
        if (this.stage === 'harvest' && this.yield === 0) {
            this.yield = this.calculateYield();
        }
    }

    updateFrost() {
        // Plants still update behind the pause menu, but frost must not bite there
        if (gamePaused || this.location !== 'outdoor' || weather.current !== 'frost') return;
        const wasReady = this.earnedFrostPlus();
        const before = this.frostDamage;
        this.frostExposure = min(100, this.frostExposure + FROST.exposurePerTick * timeSpeed);
        this.frostDamage = min(100, this.frostDamage +
            FROST.exposurePerTick * timeSpeed * FROST.damagePerExposure * (1 - frostResistance(this.strain)) *
            (player.inventory.frostCover ? FROST.coverDamage : 1) * (wellFed(this, 'potassium') ? FEED_ROLE.tough : 1));

        if (!wasReady && this.earnedFrostPlus()) {
            addNotification(`[frost] ${this.strain} is FROST+! Keep damage under ${FROST.maxDamage}%`, 'success', { strain: this.strain });
        }
        if (before < FROST.warnDamage && this.frostDamage >= FROST.warnDamage) {
            addNotification(`[frost] Frost damage on ${this.strain}: harvest or warm it!`, 'warning', { strain: this.strain, about: 'frost', plant: this });
        }
    }

    earnedFrostPlus() {
        return this.frostExposure >= FROST.minExposure && this.frostDamage < FROST.maxDamage;
    }

    // FROST+ by its seed, or earned in this plant's own lifetime
    isFrostPlus() {
        return this.frostPlus || this.earnedFrostPlus();
    }

    warm() {
        this.frostDamage = max(0, this.frostDamage - FROST.warmDamage);
        this.frostExposure = max(0, this.frostExposure - FROST.warmExposure);
    }

    calculateHealth() {
        let healthFactors = [];
        
        // Nutrient health
        let avgNutrients = (this.nutrients.nitrogen + this.nutrients.phosphorus + this.nutrients.potassium) / 3;
        healthFactors.push(avgNutrients);

        // Water health
        healthFactors.push(this.water);

        // Light health (optimal range 70-100)
        if (this.light >= 70) healthFactors.push(100);
        else healthFactors.push(this.light * 1.4);

        // Pest damage
        healthFactors.push(100 - this.pests);

        this.health = healthFactors.reduce((a, b) => a + b, 0) / healthFactors.length;

        // Frost damage weighs as much as pests do
        this.health = max(0, this.health - this.frostDamage / 4);
    }

    updateColor() {
        // Nitrogen deficiency - yellow leaves
        if (this.nutrients.nitrogen < 30) {
            this.currentColor[0] = 255;
            this.currentColor[1] = 255;
            this.currentColor[2] = 100;
        }
        // Phosphorus deficiency - purple/dark leaves
        else if (this.nutrients.phosphorus < 30) {
            this.currentColor[0] = 150;
            this.currentColor[1] = 100;
            this.currentColor[2] = 200;
        }
        // Potassium deficiency - brown edges
        else if (this.nutrients.potassium < 30) {
            this.currentColor[0] = 180;
            this.currentColor[1] = 150;
            this.currentColor[2] = 100;
        }
        // Overwatering - droopy dark green
        else if (this.water > 90) {
            this.currentColor[0] = 80;
            this.currentColor[1] = 120;
            this.currentColor[2] = 80;
        }
        // Underwatering - wilted brown
        else if (this.water < 20) {
            this.currentColor[0] = 140;
            this.currentColor[1] = 120;
            this.currentColor[2] = 80;
        }
        // Pest damage - spotted/damaged
        else if (this.pests > 40) {
            this.currentColor[0] = this.baseColor[0] * 0.7;
            this.currentColor[1] = this.baseColor[1] * 0.7;
            this.currentColor[2] = this.baseColor[2] * 0.7;
        }
        // Healthy
        else {
            this.currentColor = [...this.baseColor];
        }
    }

    calculateYield() {
        if (this.gender === 'male') return 0;
        let baseYield = this.height * 0.5;
        let healthMultiplier = this.health / 100;
        return floor(baseYield * healthMultiplier * this.buds.length * 0.5 * (wellFed(this, 'phosphorus') ? FEED_ROLE.bud : 1));
    }

    // What the parts below are drawn with. still: nothing sways or twinkles.
    artView(still = false) {
        const cues = plantCues(this);
        const seed = fxSeed(this);
        const budget = fxBudget();
        const light = plantLight(this.location);
        const lit = light.x < 0 ? -1 : 1;
        const t = still || reducedMotion.matches ? 0 : (photo ? photo.at : millis()) / 1000;

        // Gentle sway: nothing at the soil, most at the tip, never wider than the leaves reach
        const reach = this.width * (this.location === 'outdoor' ? 0.06 : 0.035);
        const sway = !t ? 0 : reach * (this.location === 'outdoor' ? constrain(windLean(this.x, 1.1, seed), -1, 1)
            : sin(t * 1.1 + seed) * 0.7 + sin(t * 0.53 + seed * 2) * 0.3);
        const bend = y => sway * pow(constrain(-y / this.height, 0, 1), 1.5);
        return { cues, seed, budget, light, lit, t, bend, shape: this.shape() };
    }

    // The pot, stem, leaves and flowers, in the plant's own coordinates
    drawBody(view) {
        this.drawPot(view);
        // Leaves that face away sit behind the stem; flowers go on last so none are hidden
        const { leaves, flowers } = view.shape;
        leaves.forEach((leaf, i) => leaf.back && this.drawLeaf(leaf, i, view));
        this.drawStem(view);
        leaves.forEach((leaf, i) => !leaf.back && this.drawLeaf(leaf, i, view));
        for (let flower of flowers) this.drawFlower(flower, view);
        const noon = view.light.lamp ? 0 : highSun();
        if (view.light.lamp) this.drawSheen(view, 0.42, 0.3);
        else if (noon > 0.02) this.drawSheen(view, 0.5 * noon, 0.12);
    }

    // The growing screen draws labels itself, after the scene's light has been laid over the plants
    display(withLabels = true) {
        const view = this.artView();
        const { cues } = view;
        push();
        translate(this.x, this.y);
        push();
        scale(this.viewScale);

        // Selection highlight with glow
        if (this.selected && gameState !== 'photo') {
            noFill();
            stroke(255, 255, 100, 200);
            strokeWeight(4);
            ellipse(0, -this.height / 2, this.halfWidth() * 1.8, this.height + 30);
            stroke(255, 255, 100, 100);
            strokeWeight(8);
            ellipse(0, -this.height / 2, this.halfWidth() * 1.9, this.height + 36);
        }

        this.drawBody(view);
        this.drawSurfaceFx(view);
        this.drawPests(view);
        if (mishapBitten(this)) this.drawNibbles(view);
        this.drawLadybug(view);
        this.drawParticles(view);

        pop();
        if (withLabels) this.drawLabels(cues);
        pop();
    }

    drawPot({ cues, seed }) {
        const potW = min(this.width, 14 + this.width * 0.4); // Half its rim. A full-grown plant outspreads its pot.
        // Pot rim highlight
        fill(180, 130, 70);
        noStroke();
        ellipse(0, -7, potW * 2.2, 12);
        
        // Pot rim
        fill(160, 110, 60);
        stroke(120, 80, 40);
        strokeWeight(2);
        ellipse(0, -5, potW * 2, 10);
        
        // Pot body with gradient effect
        noStroke();
        for (let i = 0; i < 5; i++) {
            let gradientY = -5 + i * 5;
            let gradientColor = map(i, 0, 5, 139, 110);
            fill(gradientColor, gradientColor * 0.65, gradientColor * 0.31);
            beginShape();
            let width1 = potW * (2 - i * 0.06);
            let width2 = potW * (2 - (i + 1) * 0.06);
            vertex(-width1 / 2, gradientY);
            vertex(width1 / 2, gradientY);
            vertex(width2 / 2, gradientY + 5);
            vertex(-width2 / 2, gradientY + 5);
            endShape(CLOSE);
        }
        
        // Pot shadow and base
        fill(80, 50, 30);
        ellipse(0, 22, potW * 1.7, 8);

        // Soil: pale and cracked when dry, dark with a sheen when wet
        const wet = constrain(this.water / 100, 0, 1);
        fill(...(cues.dry ? [158, 120, 80] : [lerp(125, 72, wet), lerp(86, 46, wet), lerp(48, 24, wet)]));
        ellipse(0, 0, potW * 1.9, 20);
        fill(...(cues.dry ? [125, 90, 58] : [lerp(98, 52, wet), lerp(64, 32, wet), lerp(34, 16, wet)]));
        for (let i = 0; i < 8; i++) {
            const n = k => fxNoise(seed, i * 4 + k);
            ellipse((n(0) * 1.6 - 0.8) * potW, n(1) * 14 - 7, 3 + n(2) * 4, 2 + n(3) * 3);
        }
        if (cues.dry) {
            stroke(88, 58, 34);
            strokeWeight(1);
            for (let side of [-1, 1]) {
                line(side * potW * 0.2, 3, side * potW * 0.45, 6);
                line(side * potW * 0.45, 6, side * potW * 0.7, 2);
                line(side * potW * 0.45, 6, side * potW * 0.5, 8);
            }
            noStroke();
        } else if (cues.watered || cues.soaked || cues.rain) {
            fill(150, 200, 235, 90);
            ellipse(-potW * 0.35, 4, potW * 0.7, 5);
            ellipse(potW * 0.45, 2, potW * 0.4, 4);
        }
        if (cues.rime) {
            fill(232, 244, 255, 150 * cues.rime);
            ellipse(0, -1, potW * 1.7, 13);
        }
    }

    drawStem({ shape, light, lit, bend, cues }) {
        const ctx = drawingContext;
        const { top, nodes, shoots } = shape;
        const green = mixRgb([104, 128, 70], this.leafColor(), 0.25);
        const w = max(1.6, this.width * 0.085);
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const path = points => {
            ctx.beginPath();
            points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        };
        // Side shoots leave the nodes and curve up; a dark edge under each, then the lit upper side
        for (let { x0, y0, mid, tip, weight } of shoots) {
            const curve = lift => {
                ctx.beginPath();
                ctx.moveTo(x0 + bend(y0), y0 + lift);
                ctx.quadraticCurveTo(mid.x + bend(mid.y), mid.y + abs(tip.x - x0) * 0.08 + lift, tip.x + bend(tip.y), tip.y + lift);
                ctx.stroke();
            };
            ctx.strokeStyle = cssRgb(green, 0.5);
            ctx.lineWidth = weight + 1.2;
            curve(0);
            ctx.strokeStyle = cssRgb(mixRgb(green.map(v => v * 1.05), [214, 230, 240], cues.rime));
            ctx.lineWidth = weight * 0.75;
            curve(-weight * 0.15);
        }

        // Main stem in three widths, thinner towards the top
        const line = [[0, 2], ...nodes.map(n => [n.x + bend(n.y), n.y]), [bend(top), top]];
        for (let i = 1; i < line.length; i++) {
            const thick = w * (1.15 - 0.65 * i / line.length);
            path([line[i - 1], line[i]]);
            ctx.strokeStyle = cssRgb(green, 0.5);
            ctx.lineWidth = thick + 1.4;
            ctx.stroke();
        }
        for (let i = 1; i < line.length; i++) {
            const thick = w * (1.15 - 0.65 * i / line.length);
            path([line[i - 1], line[i]]);
            ctx.strokeStyle = cssRgb(green);
            ctx.lineWidth = thick;
            ctx.stroke();
            path([line[i - 1], line[i]].map(([x, y]) => [x + lit * thick * 0.22, y]));
            ctx.strokeStyle = `rgba(${light.rgb}, ${0.15 + 0.3 * light.strength})`;
            ctx.lineWidth = thick * 0.3;
            ctx.stroke();
        }
        // Nodes: a swollen ring where each pair of leaves and shoots meets the stem
        nodes.forEach((n, i) => {
            const thick = w * (1.15 - 0.65 * (i + 1) / line.length);
            ctx.fillStyle = cssRgb(green, 1.15);
            ctx.strokeStyle = cssRgb(green, 0.5);
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.ellipse(n.x + bend(n.y), n.y, thick * 0.85, thick * 0.5, 0, 0, TWO_PI);
            ctx.fill();
            ctx.stroke();
        });

        // The two plain, round leaves a seedling starts with
        if (shape.seedLeaves) {
            const size = 6 * shape.seedLeaves;
            const y = nodes[0].y * 0.55;
            ctx.fillStyle = cssRgb(this.leafColor(), 1.15);
            ctx.strokeStyle = cssRgb(this.leafColor(), 0.5);
            ctx.lineWidth = 0.7;
            for (let side of [-1, 1]) {
                ctx.beginPath();
                ctx.ellipse(side * size + bend(y), y - 1, size, size * 0.45, side * -0.2, 0, TWO_PI);
                ctx.fill();
                ctx.stroke();
            }
        }
        ctx.restore();
    }

    // How far a leaf is turned just now. Thirsty or failing ones hang; healthy ones flutter a little.
    leafTurn(leaf, i, { cues, seed, budget, t }) {
        const side = leaf.angle < 0 ? -1 : 1;
        const wilt = cues.dry || cues.weak ? side * max(0, 2.75 - abs(leaf.angle)) * 0.6 : 0;
        return leaf.angle + wilt + (budget.flutter ? sin(t * 1.7 + i * 1.3 + seed) * 0.03 : 0);
    }

    drawLeaf(leaf, i, view) {
        const { cues, seed, lit, bend } = view;
        if (leaf.size < 1.5) return;
        const ctx = drawingContext;
        const form = PLANT_FORMS[strainDatabase[this.strain].leafShape];
        const spotted = cues.pests && fxNoise(seed, i + 100) < 0.3;
        const color = spotted ? [100, 80, 60] : this.leafColor();
        const x = leaf.x + bend(leaf.y);

        ctx.strokeStyle = cssRgb(mixRgb(this.leafColor(), [150, 110, 70], 0.3), leaf.back ? 0.65 : 0.85);
        ctx.lineWidth = max(0.8, leaf.size * 0.05);
        ctx.beginPath();
        ctx.moveTo(leaf.x0 + bend(leaf.y0), leaf.y0);
        ctx.lineTo(x, leaf.y);
        ctx.stroke();

        const spriteFor = frost => leafSprite(leaf.size * this.viewScale * pixelDensity(), leaf.leaflets, form.width,
            leaf.back ? color.map(v => v * 0.74) : color, lit,
            { scorched: !!(cues.dry || cues.weak || cues.lacking), bitten: spotted, frost });
        ctx.save();
        ctx.translate(x, leaf.y);
        ctx.rotate(this.leafTurn(leaf, i, view));
        ctx.scale(leaf.size * leaf.flat, leaf.size);
        paintRimed(cues.rime, frost => {
            const sprite = spriteFor(frost);
            ctx.drawImage(sprite, 0, 0, sprite.width, sprite.height * LEAF_BOX.used / LEAF_BOX.size,
                -LEAF_BOX.x, -LEAF_BOX.y, LEAF_BOX.size, LEAF_BOX.used);
        });
        ctx.restore();
    }

    drawFlower(flower, { shape, cues, lit, bend }) {
        const ctx = drawingContext;
        const { size, i } = flower;
        const px = size * this.viewScale * pixelDensity();
        ctx.save();
        ctx.translate(flower.x + bend(flower.y), flower.y);
        if (this.gender === 'male') {
            ctx.scale(size, size);
            paintRimed(cues.rime, frost => ctx.drawImage(sacSprite(px, i % 3, cues.ready, lit, frost),
                -SAC_BOX.x, -SAC_BOX.y, SAC_BOX.size, SAC_BOX.size));
        } else {
            const ripeness = cues.ready ? 1 : min(3, floor(shape.bloom * 4)) / 4; // Full only at harvest
            const color = strainTones(this.baseColor).flower;
            const form = FLOWER_FORMS[strainDatabase[this.strain].budDensity];
            const spriteFor = frost => colaSprite(px, i % 3, flower.share === 1 ? topCola(form) : form, color,
                this.leafColor(), ripeness, lit, frost);
            ctx.rotate(flower.tilt);
            ctx.scale(size, size);
            paintRimed(cues.rime, frost => ctx.drawImage(spriteFor(frost), -COLA_BOX.x, -COLA_BOX.y, COLA_BOX.size, COLA_BOX.size));
        }
        ctx.restore();
    }

    // Lamplight or high sun catching the upper leaves, along one side of the middle rib
    drawSheen(view, alpha, from) {
        const ctx = drawingContext;
        const { shape, bend, light, lit } = view;
        ctx.save();
        ctx.strokeStyle = `rgba(${light.rgb}, ${alpha})`;
        ctx.lineCap = 'round';
        ctx.lineWidth = max(1.1 / this.viewScale, this.width * 0.022);
        ctx.beginPath();
        shape.leaves.forEach((leaf, i) => {
            if (leaf.back || leaf.size < 6 || leaf.y > shape.top * from) return;
            const turn = this.leafTurn(leaf, i, view);
            const at = along => [leaf.x + bend(leaf.y) + sin(turn) * leaf.size * along + cos(turn) * lit * leaf.size * 0.05,
                leaf.y - cos(turn) * leaf.size * along + sin(turn) * lit * leaf.size * 0.05];
            ctx.moveTo(...at(0.3));
            ctx.lineTo(...at(0.72));
        });
        ctx.stroke();
        ctx.restore();
    }

    // Droplets, frost crystals and ripe glints resting on the plant. These stay without motion.
    drawSurfaceFx({ shape, cues, seed, budget, t, bend }) {
        const unit = 1 / this.viewScale; // Keeps sprites legible when a tall plant is scaled down
        const leaves = shape.leaves.filter(leaf => !leaf.back && leaf.size > 5);
        const onLeaves = (name, count, size, alpha) => {
            const step = max(1, leaves.length / count);
            for (let k = 0; k * step < leaves.length; k++) {
                const leaf = leaves[floor(k * step)];
                const px = max(size * 0.6, min(size * unit, 17)) * (0.75 + fxNoise(seed, k + 200) * 0.5);
                const along = leaf.size * (0.3 + fxNoise(seed, k + 230) * 0.3);
                drawFxSprite(name, leaf.x + bend(leaf.y) + sin(leaf.angle) * along, leaf.y - cos(leaf.angle) * along,
                    px, alpha, name === 'flake' ? fxNoise(seed, k + 260) * PI : 0);
            }
        };
        if (cues.rime) onLeaves('flake', budget.sprites, 13, cues.rime);
        else if (cues.watered || cues.rain) onLeaves('drop', budget.sprites, 7, cues.rain ? 0.9 : 0.45 + 0.5 * cues.watered);

        if (cues.ready && this.gender === 'female') {
            shape.flowers.slice(-budget.sprites).forEach((flower, k) => {
                const twinkle = t ? 0.6 + 0.4 * sin(t * 2 + k * 2.1 + seed) : 0.9;
                drawFxSprite('glint', flower.x + bend(flower.y) + (fxNoise(seed, k + 300) - 0.5) * flower.size * 0.3,
                    flower.y - flower.size * (0.35 + fxNoise(seed, k + 330) * 0.4), min(11 * unit, 20), twinkle * 0.85);
            });
        }
    }

    // The leaf at a node on one side, or the next best one that is big enough
    findLeaf({ node, side, shoot = false }, shape, least) {
        const find = n => shape.leaves.findIndex(leaf => leaf.node === n && leaf.side === side && !!leaf.shoot === shoot);
        const i = [node, 2, 0].map(find).find(i => i !== -1 && shape.leaves[i].size > least);
        return i === undefined ? shape.leaves.findIndex(leaf => leaf.node === 0 && leaf.side === side && !leaf.shoot) : i;
    }

    // A point on a leaf's middle leaflet, across and along it, in the leaf's own length
    onLeaf(i, across, along, view) {
        const leaf = view.shape.leaves[i];
        const turn = this.leafTurn(leaf, i, view);
        const a = across * leaf.size * leaf.flat, b = along * leaf.size;
        return { x: leaf.x + view.bend(leaf.y) + cos(turn) * a + sin(turn) * b, y: leaf.y + sin(turn) * a - cos(turn) * b, turn };
    }

    // Where walker k is on its way round a leaf, and which way it faces. Placed from the leaf as it is
    // drawn, so it goes wherever the wind takes the leaf.
    crawlLeaf(i, k, view, walks = pestWalks) {
        const { round: r, walking } = pestWalk(walks, this, k);
        const wide = PLANT_FORMS[strainDatabase[this.strain].leafShape].width * 0.85, long = 0.34;
        const at = this.onLeaf(i, sin(r) * wide, 0.52 - cos(r) * long, view);
        return { ...at, angle: at.turn + atan2(cos(r) * wide * view.shape.leaves[i].flat, sin(r) * long), walking };
    }

    crawlStem(share, k, view) {
        const { round: r, walking } = pestWalk(pestWalks, this, k);
        const wide = max(1.6, this.width * 0.085) * 0.55, long = -view.shape.top * 0.09;
        const y = view.shape.top * share + cos(r) * long;
        return { x: view.bend(y) + sin(r) * wide, y, angle: atan2(cos(r) * wide, sin(r) * long), walking };
    }

    // Move on those that may walk: hosts are their leaves, or -1 for the stem. All keep about the same
    // pace on screen, and a bad infestation is busier.
    walkPests(hosts, moving, view, walks = pestWalks) {
        const walk = walks.get(this) || { t: view.t, steps: [] };
        walks.set(this, walk);
        const passed = constrain(view.t - walk.t, 0, 0.1);
        walk.t = view.t;
        const pace = lerp(0.5, 0.85, constrain(this.pests / 80, 0, 1));
        hosts.forEach((host, k) => {
            if (k >= moving) return;
            const reach = (host < 0 ? -view.shape.top * 0.09 : view.shape.leaves[host].size * 0.34) * this.viewScale;
            walk.steps[k] = (walk.steps[k] || 0) + passed * pace * (1 + 0.12 * (k % 3)) * min(1.3, 14 / max(1, reach));
        });
    }

    // Insects on their leaves and stem, the marks they leave, and a spray clearing them
    drawPests(view) {
        const spray = sprayOn(this);
        if (!(this.pests > 0) && !spray) return;
        const { shape, seed, t } = view;
        const ctx = drawingContext;
        const unit = 1 / this.viewScale;
        // The same on screen whatever the plant is scaled to. A few are drawn larger, to be found, than a crowd.
        const size = constrain(this.labelH / 4.2, 9.5, 13) * lerp(1.2, 1, constrain(this.pests / 45, 0, 1)) * unit;
        const flip = seed % 2 ? 1 : -1;
        const still = !t || fxLoad.level >= 2;
        const put = (sprite, x, y, w, angle = 0, alpha = 1) => {
            ctx.save();
            ctx.globalAlpha *= alpha;
            ctx.translate(x, y);
            ctx.rotate(angle);
            ctx.drawImage(sprite, -w / 2, -w / 2, w, w);
            ctx.restore();
        };

        const left = pestCount(this.pests);
        const count = spray ? max(left, pestCount(spray.before)) : left;
        const hosts = PEST_SPOTS.slice(0, count).map(spot => spot.stem ? -1 : this.findLeaf({ ...spot, side: spot.side * flip }, shape, 8 * unit));

        const marked = spray && spray.share < 0.6 ? spray.before : this.pests;
        if (marked > PEST_BANDS[2].over) {
            const px = size * 0.45;
            const sprite = pestSprite('bite', px * this.viewScale * pixelDensity());
            for (let i of new Set(hosts.slice(0, pestCount(marked)))) {
                if (i < 0) continue;
                const [angle, length] = LEAFLETS[shape.leaves[i].leaflets][1];
                for (let [side, along] of BITES.slice(0, marked > PEST_BANDS[1].over ? 3 : 2)) {
                    const at = this.onLeaf(i, sin(angle) * length * along * side, cos(angle) * length * along, view);
                    put(sprite, at.x, at.y, px, at.turn);
                }
            }
        }

        this.walkPests(hosts, still ? 0 : min(left, pestsMoving()), view);
        const insect = pestSprite('aphid', size * this.viewScale * pixelDensity());
        const hit = []; // The ones being washed off: where, and how far along
        hosts.forEach((host, k) => {
            const at = host >= 0 ? this.crawlLeaf(host, k, view) : this.crawlStem(PEST_SPOTS[k].stem, k, view);
            if (k < left) {
                put(insect, at.x, at.y, size, at.angle + (at.walking && !still && k < pestsMoving() ? sin(t * 16 + k) * 0.13 : 0));
                return;
            }
            // One after another, and each only once its own puff has reached it. All at once if nothing moves.
            const since = spray.share - (still ? 0 : 0.35 * (k - left) / (count - left));
            hit.push({ ...at, since });
            const gone = still ? 0.55 : constrain((since - 0.22) / 0.4, 0, 1);
            if (gone < 1) put(insect, at.x, at.y + (still ? 0 : gone * gone * 34 * unit), size, at.angle + (still ? 0 : gone * 3), 1 - gone);
        });

        // A puff for each insect that goes, and none for those that stay
        const mist = hit.length && pestSprite('mist', 60);
        for (let { x, y, since } of hit) {
            if (since < 0) continue;
            const fly = still ? 1 : min(1, since / 0.22), spread = still ? 0.5 : constrain((since - 0.18) / 0.45, 0, 1);
            if (spread >= 1) continue;
            const from = { x: -this.halfWidth() * flip, y: y - 12 * unit };
            const w = size * (1.2 + 1.6 * spread);
            const px = lerp(from.x, x, fly), py = lerp(from.y, y, fly);
            put(mist, px, py, w, 0, still ? 0.7 : 0.95 * (1 - spread) * min(1, since * 12));
            if (!still && fly < 1) put(mist, lerp(px, from.x, 0.25), lerp(py, from.y, 0.25), w * 0.6, 0, 0.6);
            else drawFxSprite('drop', x + size * 0.5, y + size * (0.4 + spread), 5 * unit, ctx.globalAlpha * (1 - spread));
        }
    }

    // Her own leaf is low on the right, clear of the tags. She sits there under reduced motion.
    // Ragged edges on the leaves nearest the animal's mouth
    drawNibbles({ shape, bend, ...view }) {
        const stage = mishapStage(), unit = 1 / this.viewScale;
        const mouth = { x: (stage.stand + stage.face * stage.reach * stage.size - this.x) * unit, y: (stage.foot - 20 * stage.size - this.y) * unit };
        const far = leaf => dist(leaf.x, leaf.y, mouth.x, mouth.y);
        const count = mishapTime() < animalBeats().bites[1] ? 2 : 3;
        const nearest = shape.leaves.map((leaf, i) => i).filter(i => shape.leaves[i].size > 6 * unit && shape.leaves[i].x * mouth.x > 0).sort((a, b) => far(shape.leaves[a]) - far(shape.leaves[b]));
        for (let i of nearest.slice(0, count)) {
            const size = shape.leaves[i].size * 0.32;
            const { x, y } = this.onLeaf(i, 0.1, 0.5, { shape, bend, ...view });
            drawingContext.drawImage(pestSprite('bite', size * this.viewScale * pixelDensity()), x - size / 2, y - size / 2, size, size);
        }
    }

    drawLadybug(view) {
        const { shape, t, bend } = view;
        const flight = ladybugFlight && ladybugFlight.plant === this ? ladybugFlight : null;
        const share = flight && t ? ((photo ? photo.at : millis()) - flight.at) / LADYBUG_FLIGHT_MS : 1;
        const flying = share < 1;
        const leaving = flying && flight.leaving;
        if (!isGuarded(this) && !leaving) return;
        const ctx = drawingContext;
        const unit = 1 / this.viewScale;
        const size = constrain(this.labelH / 2.3, 18, 24) * unit;
        const leafy = [1, 0, 3].map(node => shape.leaves.findIndex(leaf => leaf.node === node && leaf.side === 1 && leaf.shoot && leaf.size > 8 * unit)).find(i => i !== -1);
        const host = leafy === undefined ? shape.leaves.length - 1 : leafy;
        this.walkPests([host], !flying && t && fxLoad.level < 2 ? 1 : 0, view, ladybugWalks);
        const spot = this.crawlLeaf(host, 0, view, ladybugWalks); // On the leaf, wherever the wind has it
        if (!flying) {
            ctx.save();
            ctx.translate(spot.x, spot.y);
            ctx.rotate(spot.angle);
            const name = spot.walking && floor(t * 9) % 2 ? 'ladybug-step' : 'ladybug';
            ctx.drawImage(pestSprite(name, size * this.viewScale * pixelDensity()), -size / 2, -size / 2, size, size);
            ctx.restore();
            return;
        }
        // In: a curve down to the leaf, a soft landing, and the wing cases close. Out: they open, and then the same curve up.
        const air = leaving ? max(0, (share - LADYBUG_OPENS) / (1 - LADYBUG_OPENS)) : min(1, share / (1 - LADYBUG_CLOSES));
        const open = leaving ? smooth01(share / (LADYBUG_OPENS * 0.8)) : 1 - smooth01((share - 1 + LADYBUG_CLOSES * 0.8) / (LADYBUG_CLOSES * 0.8));
        const side = this.x < width / 2 ? 1 : -1;
        const path = away => ({ x: side * (112 * pow(away, 1.15) - 20 * sin(away * PI)) * unit, y: -(74 * sin(away * PI * 0.62) + 12 * away) * unit });
        const away = leaving ? pow(air, 1.7) : pow(1 - air, 1.8);
        const at = path(away), next = path(away + (leaving ? 0.02 : -0.02));
        const turn = (from, to, share) => from + atan2(sin(to - from), cos(to - from)) * share; // The short way round
        const angle = turn(spot.angle, atan2(next.x - at.x, -(next.y - at.y)), smooth01(away / 0.16));
        const landing = leaving ? -sin(constrain(share / LADYBUG_OPENS, 0, 1) * PI) : sin(constrain((share - 1 + LADYBUG_CLOSES) / (LADYBUG_CLOSES * 0.5), 0, 1) * PI);
        ctx.save();
        ctx.fillStyle = `rgba(12, 26, 10, ${0.34 * (1 - smooth01(away / 0.3))})`; // Her shadow waits on the leaf
        discs(ctx, [[spot.x + away * 20 * unit, spot.y + (1.5 + away * 12) * unit, size * (0.4 + away)]]);
        ctx.globalAlpha *= min(1, (leaving ? 1 - share : share) * 8);
        ctx.translate(spot.x + at.x, spot.y + at.y + sin(t * 8) * 4 * unit * min(1, away * 4));
        ctx.rotate(angle);
        const near = size * (1 + 0.22 * smooth01(away / 0.5));
        ctx.scale(near * (1 + 0.12 * landing), near * (1 - 0.14 * landing));
        paintLadybug(ctx, open, 0.5 + 0.5 * sin(t * 58), 0);
        ctx.restore();
    }

    // Falling drops or crystals. Position is a pure function of time, so there is nothing to track.
    drawParticles({ cues, seed, budget, t }) {
        // Drips after watering. Rain and snow belong to the whole field.
        if (cues.watered <= 0.5) return;
        for (let k = 0; k < budget.particles; k++) {
            const phase = (t * 0.9 + fxNoise(seed, k + 400)) % 1;
            drawFxSprite('drop', (fxNoise(seed, k + 430) * 1.8 - 0.9) * this.width, -(this.height + 10) * (1 - phase),
                min(6 / this.viewScale, 9), 0.85 * sin(phase * PI));
        }
    }

    drawLabels(cues) {
        // They stay at a readable size whatever the plant is scaled to
        const unit = this.labelH / 44;
        // Worded tags, so no state depends on colour or movement alone
        const tags = [];
        const taken = !plants.includes(this); // Being carried off: no longer the player's to look after
        if (taken) {
            if (!mishapScene) return;
            cues = {};
            tags.push(mishapScene.kind === 'raid' ? ['[siren] RAID', [190, 52, 44], [255, 255, 255]] : ['[theft] THEFT', [214, 204, 240], [36, 24, 60]]);
        }
        if (mishapBitten(this)) tags.push(['[bite] NIBBLED', [232, 150, 84], [44, 18, 0]]);
        if (cues.ready) tags.push(['READY', [255, 205, 60], [50, 35, 0]]);
        if (this.isFrostPlus() && !taken) tags.push(['FROST+', [215, 238, 255], [15, 45, 80]]);
        if (cues.frost) tags.push(['[frost] FROST', [205, 232, 255], [15, 45, 80]]);
        if (cues.dry) tags.push(['[water] DRY', [225, 120, 45], [40, 15, 0]]);
        const pests = taken ? 0 : pestShown(this);
        const band = pestBand(pests);
        const heavy = pests > PEST_BANDS[1].over;
        textFont(UI_FONT);
        textSize(9);
        let level = band && `[pests] ${band.name.toUpperCase()} ${pestPercent(pests)}`;
        if (band && wordsWidth(level) > this.slotW - 8) level = `[pests] ${band.short} ${pestPercent(pests)}`; // The narrowest slots
        if (heavy) tags.push([level, [190, 52, 44], [255, 255, 255]]);
        if (cues.lacking) tags.push([`[${cues.lacking}] NEEDS ${FEED_LETTERS[cues.lacking]}`, [245, 235, 120], [50, 40, 0]]);
        if (band && !heavy) tags.push([level, [246, 216, 150], [52, 32, 4]]);
        if (!band && !taken && (recentChange(this) || {}).id === 'pesticide') tags.push(['[pests] CLEARED', [170, 226, 190], [12, 48, 28]]);
        if (cues.watered || cues.soaked) tags.push(['[water] WET', [70, 150, 215], [255, 255, 255]]);
        const b = this.bounds();
        const h = 15 * unit;
        textFont(UI_FONT);
        textAlign(CENTER, CENTER);
        // Wide enough for its words at the smallest size, which matters most with five narrow slots
        textSize(9);
        if (isGuarded(this)) { // Always among the three
            const time = guardLeft(this);
            const word = [`Ladybug Guard ${time}`, `Guard ${time}`].find(word => textWidth(word) + h + 10 <= this.slotW - 2) || time;
            tags.splice(min(2, tags.length), Infinity, [word, [255, 243, 222], [66, 18, 16], true]);
        }
        const w = min(this.slotW - 2, max(40 * unit, ...tags.slice(0, 3).map(([word, , , guard]) => wordsWidth(word) + 8 + (guard ? h : 0))));
        tags.slice(0, 3).forEach(([word, bg, ink, guard], i) => {
            const x = b.x - this.x + 1, y = b.y - this.y + i * (h + 2);
            stroke(0, 150);
            strokeWeight(1);
            fill(...bg);
            rect(x, y, w, h, h / 2);
            noStroke();
            fill(...ink);
            const side = guard ? h : 0; // Room for her picture
            fitText(word, x + (w + side) / 2, y + h / 2, w - 6 - side, 10 * unit);
            if (guard) drawingContext.drawImage(pestSprite('ladybug', h * pixelDensity()), x + 2, y + 0.5, h - 1, h - 1);
        });
    }

    // Widest reach of pot and leaves either side of the stem, unscaled
    halfWidth() {
        return this.width * 1.3 + 17;
    }

    // On-screen box of the plant down to the foot of its place in the tray strip; this is also the hit area
    bounds() {
        const w = min(this.slotW, max(48, this.halfWidth() * 2 * this.viewScale));
        const top = this.y - (this.height + 20) * this.viewScale;
        return { x: this.x - w / 2, y: top, w, h: this.y + 26 * this.viewScale + this.labelH - top };
    }

    isClicked(mx, my) {
        const b = this.bounds();
        return mx > b.x && mx < b.x + b.w && my > b.y && my < b.y + b.h;
    }

    addWater(amount) {
        this.water = min(100, this.water + amount);
        this.lastWatered = gameTime;
    }

    feed(nutrientType, amount) {
        if (nutrientType === 'nitrogen') {
            this.nutrients.nitrogen = min(100, this.nutrients.nitrogen + amount);
        } else if (nutrientType === 'phosphorus') {
            this.nutrients.phosphorus = min(100, this.nutrients.phosphorus + amount);
        } else if (nutrientType === 'potassium') {
            this.nutrients.potassium = min(100, this.nutrients.potassium + amount);
        }
        this.lastFed = gameTime;
    }

    treatPests() {
        this.pests = max(0, this.pests - 50);
    }
}

// === INTERFACE STYLE ===
// A farm's own materials: dark walnut behind everything and under every conversation, spruce-green
// paint for menus and cards, muted brass for focus, selection and the main action, and kraft paper
// for orders and Journal details. The colours here are what text is checked against. The grain over
// them is faint, and the game looks finished without it.
const TITLE_FONT = 'Caprasimo, Georgia, serif'; // One weight, for titles and the title screen's main buttons
const UI_FONT = 'Figtree, system-ui, sans-serif'; // Two weights: 600 as normal, 800 as bold
const UI = {
    bg: [21, 15, 11],
    walnut: [49, 30, 20],
    surface: [29, 54, 37],
    raised: [36, 67, 45],
    edge: [124, 112, 78],
    ink: [250, 241, 220],
    soft: [214, 207, 183],
    brass: [236, 196, 112], // Focus, what is selected, and where to look
    sage: [170, 222, 150], // Good, done and owned
    warn: [255, 178, 140],
    grain: 'spruce' // The material of cards
};
const NIGHT = { ...UI };
const PAPER = { // The same names, as they read on kraft paper
    bg: [176, 134, 82],
    surface: [224, 189, 136],
    raised: [236, 207, 160],
    edge: [140, 100, 56],
    ink: [44, 27, 13],
    soft: [74, 47, 22],
    brass: [98, 46, 4],
    sage: [24, 64, 24],
    warn: [126, 24, 12],
    grain: 'kraft'
};

// Draw something on kraft paper: whatever it is made of takes its colours from UI, and so reads as ink
function onPaper(draw) {
    Object.assign(UI, PAPER);
    try {
        draw();
    } finally {
        Object.assign(UI, NIGHT);
    }
}

const BUTTON_LOOKS = {
    primary: { fill: [208, 163, 80], edge: [246, 218, 156], ink: [36, 23, 8] },
    secondary: { fill: [38, 78, 51], edge: [126, 142, 96], ink: UI.ink },
    quiet: { fill: [60, 41, 28], edge: [140, 113, 78], ink: UI.ink, grain: 'board' },
    selected: { fill: [49, 95, 62], edge: UI.brass, ink: UI.ink, weight: 3 },
    danger: { fill: [142, 50, 36], edge: UI.warn, ink: UI.ink }, // Confirms a loss
    dimmed: { fill: [45, 34, 26], edge: [92, 77, 57], ink: [196, 186, 162], grain: 'board' }, // Pressable, but not useful yet
    done: { fill: [26, 52, 35], edge: UI.sage, ink: UI.sage }, // Nothing left to do
    disabled: { fill: [37, 31, 26], edge: [98, 87, 72], ink: [170, 160, 142], grain: 'board' }
};
// Every card says the same thing in the same way. Colours are UI names, so they hold on paper too.
const CARD_STATES = {
    plain: { fill: 'surface', edge: 'edge', weight: 1.5 },
    picked: { fill: 'raised', edge: 'brass', weight: 3 },
    live: { fill: 'surface', edge: 'brass', weight: 2 }, // Something to do here
    done: { fill: 'raised', edge: 'sage', weight: 2 },
    earned: { fill: 'raised', edge: 'brass', weight: 2 }, // A trophy
    locked: { fill: 'bg', edge: 'edge', weight: 2, dashed: true }, // Not yet: a broken edge
    empty: { fill: 'bg', edge: 'brass', weight: 2, dashed: true } // A place to fill
};

// === MATERIALS ===
// One picture holds four surfaces: carved walnut, worn spruce paint, kraft paper, and dark board with
// brass corners. It is used two ways. Cards, buttons and bars are flat colour with a faint grain over
// it. Panels are boards, with the picture's own carved, worn or brass edges. Both are made once for
// the size they are shown at and kept. Without the picture there are only the flat colours.
const GRAIN = { inset: 70, side: 372, spread: { kraft: 0.028 }, usual: 0.055, most: 0.15 }; // Inside the edges of a surface, in its own pixels
const BOARD_LIMIT = 6e6; // Pixels kept in all
let materials = null; // name -> { x, y }, once the picture is here
let materialArt = null;
let materialCell = 512;
let carving = null; // The leaf carved into the walnut, lifted off it
const boardCache = new Map(); // Least recently used first
const grainCache = {}; // name -> { scale, pattern, tile, colors: the same over each colour it is used on }

function loadUiArt(ui) {
    const img = new Image();
    img.onload = () => {
        try {
            materialCell = ui.cell;
            materialArt = img;
            materials = Object.fromEntries(Object.entries(ui.materials).map(([name, [column, row]]) => [name, { x: column * ui.cell, y: row * ui.cell }]));
            carving = carvedLeaf();
            for (let name of Object.keys(materials)) grainOf(name); // Ready before a menu is first opened
        } catch (e) {
            materials = carving = null;
            console.log('Material art cannot be read, using flat colours:', e);
        }
    };
    img.src = STRAIN_ART_ROOT + ui.atlas;
}

const surfaceDensity = () => min(2, pixelDensity()); // Finer than this is not seen, and costs four times as much
const surfaceScale = () => 0.1 * max(3, round(metrics().k * 4)); // Of the picture's pixels, in steps: resizing a window seldom needs new ones

function blankCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = max(1, round(w));
    c.height = max(1, round(h));
    return c;
}

// How a surface is lighter or darker than its own average, as faint white or brown. It is mirrored
// both ways, so that it repeats without a seam.
function grainOf(name) {
    if (!materials || !materials[name]) return null;
    const scale = surfaceScale() * surfaceDensity();
    const kept = grainCache[name];
    if (kept && kept.scale === scale) return kept.pattern;
    const n = max(8, round(GRAIN.side * scale)), { x, y } = materials[name];
    const tile = blankCanvas(n, n), ctx = tile.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(materialArt, x + GRAIN.inset, y + GRAIN.inset, GRAIN.side, GRAIN.side, 0, 0, n, n);
    const shot = ctx.getImageData(0, 0, n, n), { data } = shot;
    const light = new Float32Array(n * n);
    let sum = 0, squares = 0;
    for (let i = 0; i < light.length; i++) {
        light[i] = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11;
        sum += light[i];
        squares += light[i] * light[i];
    }
    const mean = sum / light.length, spread = Math.sqrt(squares / light.length - mean * mean) || 1;
    for (let i = 0; i < light.length; i++) {
        const off = (light[i] - mean) / spread * (GRAIN.spread[name] || GRAIN.usual);
        data.set(off > 0 ? [255, 250, 235] : [34, 18, 6], i * 4);
        data[i * 4 + 3] = 255 * min(GRAIN.most, Math.abs(off) * (off > 0 ? 0.6 : 1.4)); // White shows more than brown
    }
    ctx.putImageData(shot, 0, 0);
    const whole = blankCanvas(n * 2, n * 2), out = whole.getContext('2d');
    for (let [fx, fy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        out.setTransform(fx, 0, 0, fy, fx < 0 ? n * 2 : 0, fy < 0 ? n * 2 : 0);
        out.drawImage(tile, 0, 0);
    }
    const pattern = out.createPattern(whole, 'repeat');
    grainCache[name] = { scale, pattern, tile: whole };
    return pattern;
}

// Pictures land on whole pixels, where they are copied as they are instead of being resampled
const onPixel = v => round(v * pixelDensity()) / pixelDensity();

function fillWith(pattern, x, y, w, h, corner) {
    const ctx = drawingContext, was = ctx.fillStyle, shrink = 1 / surfaceDensity();
    pattern.setTransform(new DOMMatrix([shrink, 0, 0, shrink, onPixel(x), onPixel(y)])); // It moves with what it is on
    ctx.fillStyle = pattern;
    ctx.beginPath();
    if (corner) ctx.roundRect(x, y, w, h, min(corner, w / 2, h / 2));
    else ctx.rect(x, y, w, h);
    ctx.fill();
    ctx.fillStyle = was; // p5 remembers what it last set
}

// Grain over whatever flat colour was just drawn there
function drawGrain(x, y, w, h, corner, name) {
    const pattern = grainOf(name);
    if (pattern && w > 0 && h > 0) fillWith(pattern, x, y, w, h, corner);
}

// Something large in one of the colours of UI. The colour and its grain are made into one, so that
// it takes no longer to draw than the colour alone
function drawSurface(x, y, w, h, corner, color, name) {
    const pattern = grainOf(name);
    if (!pattern) {
        fill(...color);
        rect(x, y, w, h, corner);
        return;
    }
    const made = grainCache[name].colors ||= {};
    if (!made[color]) {
        const { tile } = grainCache[name];
        const c = blankCanvas(tile.width, tile.height), ctx = c.getContext('2d', { alpha: false });
        ctx.fillStyle = rgbCss(color);
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(tile, 0, 0);
        made[color] = ctx.createPattern(c, 'repeat');
    }
    fillWith(made[color], x, y, w, h, corner);
}

// Cover a place with part of the picture: as many copies as fit near to its own scale, every other
// one turned round, and an odd number each way, so that each edge meets what is next to it
function mirrorFill(ctx, from, to, scale) {
    if (to.w <= 0 || to.h <= 0) return;
    const odd = n => max(1, 2 * round((n - 1) / 2) + 1);
    const cols = odd(to.w / (from.w * scale)), rows = odd(to.h / (from.h * scale));
    const at = (start, length, count, i) => round(start + length * i / count);
    for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
            const x = at(to.x, to.w, cols, i), y = at(to.y, to.h, rows, j);
            const w = at(to.x, to.w, cols, i + 1) - x, h = at(to.y, to.h, rows, j + 1) - y;
            ctx.save();
            ctx.translate(x + (i % 2) * w, y + (j % 2) * h);
            ctx.scale(i % 2 ? -1 : 1, j % 2 ? -1 : 1);
            ctx.drawImage(materialArt, from.x, from.y, from.w, from.h, 0, 0, w, h);
            ctx.restore();
        }
    }
}

// A panel's own board, corners and all, or null without the picture
function boardArt(name, w, h) {
    if (!materials || !materials[name]) return null;
    const density = surfaceDensity();
    const key = [name, round(w), round(h), density, surfaceScale()].join();
    const kept = boardCache.get(key);
    if (kept) {
        boardCache.delete(key);
        boardCache.set(key, kept);
        return kept;
    }
    const c = blankCanvas(w * density, h * density), ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.roundRect(0, 0, c.width, c.height, 10 * density);
    ctx.clip();
    const { x, y } = materials[name], corner = 88, mid = materialCell - corner * 2, far = materialCell - corner;
    const scale = min(surfaceScale(), h / 210, w / 210) * density, side = round(corner * scale); // In whole pixels, so nothing shows between the pieces
    const columns = [[0, corner, 0, side], [corner, mid, side, c.width - side * 2], [far, corner, c.width - side, side]];
    const lines = [[0, corner, 0, side], [corner, mid, side, c.height - side * 2], [far, corner, c.height - side, side]];
    for (let [sx, sw, dx, dw] of columns) {
        for (let [sy, sh, dy, dh] of lines) mirrorFill(ctx, { x: x + sx, y: y + sy, w: sw, h: sh }, { x: dx, y: dy, w: dw, h: dh }, scale);
    }
    if (name === 'kraft') { // To the same lightness as the paper cards
        ctx.fillStyle = 'rgba(255, 244, 220, 0.2)';
        ctx.fillRect(0, 0, c.width, c.height);
    }
    boardCache.set(key, c);
    let held = [...boardCache.values()].reduce((sum, b) => sum + b.width * b.height, 0);
    for (let [old, b] of boardCache) {
        if (held <= BOARD_LIMIT || old === key) break;
        held -= b.width * b.height;
        boardCache.delete(old);
    }
    return c;
}

// The upright leaf and the fern beside it, from the lower left corner of the walnut: what stands out
// from the wood round it, in brass
const CARVED = { x: 5, y: 450, w: 80, h: 54 }; // In the picture's own pixels
function carvedLeaf() {
    const { x, y } = materials.walnut;
    const c = blankCanvas(CARVED.w, CARVED.h), ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(materialArt, x + CARVED.x, y + CARVED.y, c.width, c.height, 0, 0, c.width, c.height);
    const shot = ctx.getImageData(0, 0, c.width, c.height), { data } = shot;
    for (let i = 0; i < data.length; i += 4) {
        const alpha = constrain((data[i + 1] - 44) / 34, 0, 1); // Green is what the wood has least of
        data.set([...UI.brass, 255 * alpha], i);
    }
    ctx.putImageData(shot, 0, 0);
    return c;
}

// A plank right across the window, for headers and the bars round the farm
function drawPlank(y, h, name = 'board') {
    push();
    noStroke();
    drawSurface(0, y, width, h, 0, UI.walnut, name);
    pop();
}

// A pair of carved leaves h tall, their stems apart either side of (cx, cy) and their ferns outwards
function drawCarving(cx, cy, h, apart) {
    if (!carving) return;
    const ctx = drawingContext, w = h * CARVED.w / CARVED.h;
    ctx.save();
    ctx.globalAlpha *= 0.75;
    ctx.imageSmoothingQuality = 'high';
    for (let way of [-1, 1]) {
        ctx.save();
        ctx.translate(cx + way * apart, cy);
        ctx.scale(way, 1);
        ctx.drawImage(carving, 0, -h / 2, w, h);
        ctx.restore();
    }
    ctx.restore();
}

// === ICONS ===
// One symbol for each action, state and stat, used wherever it comes up, drawn like the plates of a
// farm field guide: one line weight over a pale wash, kept within 2.5 to 21.5 of a 24 x 24 grid.
// Each is 'silhouette|details': closed shapes that take the wash, then lines drawn over them.
// Words can carry them: '[water] Water' draws the drop in front of the word, in fitText,
// fitParagraph, drawStat, drawCardName and Button labels. A named strain gets its own badge instead.
const MENU_ICONS = {
    // Places and menus
    achievements: 'M7 3.5H17V9.5A5 5 0 0 1 7 9.5Z|M7 5.5H3.5V7A3.5 3.5 0 0 0 7 10.5M17 5.5H20.5V7A3.5 3.5 0 0 1 17 10.5M12 14.5V20.5M7.5 20.5H16.5',
    journal: 'M12 6.5C10 5 7 4.5 2.5 4.5V18.5C7 18.5 10 19 12 20.5C14 19 17 18.5 21.5 18.5V4.5C17 4.5 14 5 12 6.5Z|M12 6.5V20.5',
    settings: 'M15 4.2A2.8 2.8 0 1 1 15 9.8A2.8 2.8 0 1 1 15 4.2ZM9 14.2A2.8 2.8 0 1 1 9 19.8A2.8 2.8 0 1 1 9 14.2Z|M2.5 7H12M18 7H21.5M2.5 17H6M12 17H21.5',
    store: 'M4.5 3.5H19.5L21.5 9.5H2.5Z|M4.5 13V20.5H19.5V13M10 20.5V15.5H14V20.5M2.5 9.5A3.2 3.2 0 0 0 8.8 9.5A3.2 3.2 0 0 0 15.2 9.5A3.2 3.2 0 0 0 21.5 9.5',
    indoor: 'M5.5 9.5L12 3.5L18.5 9.5V20.5H5.5Z|M2.5 12.2L5.5 9.5M21.5 12.2L18.5 9.5M9.5 20.5V14.5H14.5V20.5',
    outdoor: 'M12 2.5A5 5 0 0 1 16.5 6.2A4 4 0 0 1 15.5 14H8.5A4 4 0 0 1 7.5 6.2A5 5 0 0 1 12 2.5Z|M2.5 20.5H21.5M12 20.5V9.5M12 13.5L9 11',
    menu: '|M13 3.5H4.5V20.5H13M10 12H21M17 7.5L21.5 12L17 16.5',
    // Moving about
    photo: 'M3 7.5H7.5L9 5H15L16.5 7.5H21V19H3Z|M12 9.5A3.5 3.5 0 1 1 12 16.5A3.5 3.5 0 1 1 12 9.5Z',
    pause: '|M8 4.5V19.5M16 4.5V19.5',
    play: 'M7 3.5L20 12L7 20.5Z|',
    back: '|M20.5 12H4M10.5 5.5L4 12L10.5 18.5',
    prev: '|M15.5 4.5L8 12L15.5 19.5',
    next: '|M8.5 4.5L16 12L8.5 19.5',
    more: '|M4.5 12H5M11.75 12H12.25M19 12H19.5',
    details: '|M9 6H20.5M9 12H20.5M9 18H20.5M3.8 6H4.2M3.8 12H4.2M3.8 18H4.2',
    status: '|M2.5 12H7L10 4.5L14 19.5L17 12H21.5',
    select: 'M4.5 3L20 10.5L13 13L10 20.5Z|',
    // Saves and the app
    save: 'M3.5 3.5H16.5L20.5 7.5V20.5H3.5Z|M8 3.5V8.5H15V3.5M7.5 20.5V14H16.5V20.5',
    install: '|M12 3V14.5M7 9.5L12 14.5L17 9.5M4 16V20.5H20V16',
    export: '|M12 15V3.5M7 8.5L12 3.5L17 8.5M4 16V20.5H20V16',
    restore: '|M4 12A8 8 0 1 0 7 5.8M7.5 2.5L6.5 6.5L10.5 7.5M12 8V12.5L15 14.5',
    update: '|M20 11A8.2 8.2 0 0 0 5.5 7.5M4.5 3V8H9.5M4 13A8.2 8.2 0 0 0 18.5 16.5M19.5 21V16H14.5',
    music: 'M6.2 14.7A2.8 2.8 0 1 1 6.2 20.3A2.8 2.8 0 1 1 6.2 14.7ZM17.2 12.7A2.8 2.8 0 1 1 17.2 18.3A2.8 2.8 0 1 1 17.2 12.7Z|M9 17.5V5L20 3V15.5',
    sound: 'M2.5 9V15H7L12 19.5V4.5L7 9Z|M15.5 9A4 4 0 0 1 15.5 15M18 5.5A9 9 0 0 1 18 18.5',
    ambience: '|M3 9H14A3 3 0 1 0 11 6M3 13.5H18.5A3 3 0 1 1 15.5 16.5M3 18H9.5',
    vibration: 'M8 3.5H16V20.5H8Z|M4 8V16M20 8V16',
    // Growing. A stat, the button that treats it and its tag on the plant all share one of these,
    // and the three feeds differ in outline (leaf, flower, sack) as well as in letter
    water: 'M12 2.5C8 8 5.5 11 5.5 14.8A6.5 6.5 0 0 0 18.5 14.8C18.5 11 16 8 12 2.5Z|M9 14.8A3 3 0 0 0 12 17.8',
    light: 'M9 17C9 14.5 5.5 13.5 5.5 9A6.5 6.5 0 0 1 18.5 9C18.5 13.5 15 14.5 15 17Z|M9.5 21.5H14.5M12 17V11.5M9.8 9.5L12 11.5L14.2 9.5',
    nitrogen: 'M2.5 2.5H12A9.5 9.5 0 0 1 21.5 12V21.5H12A9.5 9.5 0 0 1 2.5 12Z|M8.8 16.3V7.7L15.2 16.3V7.7',
    phosphorus: 'M12 4A4.2 4.2 0 0 1 18.9 8A4.2 4.2 0 0 1 18.9 16A4.2 4.2 0 0 1 12 20A4.2 4.2 0 0 1 5.1 16A4.2 4.2 0 0 1 5.1 8A4.2 4.2 0 0 1 12 4Z|M9.8 16.5V7.8H12.6A2.7 2.7 0 0 1 12.6 13.2H9.8',
    potassium: 'M9 6.5H15C19.5 8.5 21.5 13 20.5 18A4 4 0 0 1 17 21.5H7A4 4 0 0 1 3.5 18C2.5 13 4.5 8.5 9 6.5Z|M9 6.5L7.5 2.5H16.5L15 6.5M9.3 10V18.2M15 10L9.3 15M11.6 13.2L15.3 18.2',
    pests: 'M12 8C16 8 17.5 11 17.5 14.5C17.5 18.5 15 21 12 21C9 21 6.5 18.5 6.5 14.5C6.5 11 8 8 12 8Z|M9 8.3A3 3 0 0 1 15 8.3M9.8 5.6L7.5 2.8M14.2 5.6L16.5 2.8M12 8V21M6.8 12.2L3 10M6.7 16.2L3 17.5M17.2 12.2L21 10M17.3 16.2L21 17.5',
    frost: '|M12 2.5V21.5M3.8 7.2L20.2 16.8M20.2 7.2L3.8 16.8M9.5 3.8L12 6.3L14.5 3.8M9.5 20.2L12 17.7L14.5 20.2',
    resist: 'M12 2.5L20 5.5V11.5C20 16.5 16.5 20 12 21.5C7.5 20 4 16.5 4 11.5V5.5Z|M8.3 11.5L11 14.2L15.8 9',
    height: '|M5.5 2.5H18.5M5.5 21.5H18.5M12 6.5V17.5M8.5 9.5L12 6L15.5 9.5M8.5 14.5L12 18L15.5 14.5',
    harvest: 'M6 3.5A2.9 2.9 0 1 1 6 9.3A2.9 2.9 0 1 1 6 3.5ZM6 14.7A2.9 2.9 0 1 1 6 20.5A2.9 2.9 0 1 1 6 14.7Z|M8.5 8.2L20.5 19M8.5 15.8L20.5 5',
    plant: 'M12 13C12 8 8 5.5 3.5 5.5C3.5 10.5 7 13 12 13ZM12 10.5C12 6.5 15.5 3.5 20.5 3.5C20.5 8 17 10.5 12 10.5Z|M12 21V10M7 21H17',
    cover: 'M2.5 20H21.5L12 4Z|M12 4V2.5M12 11L8 20M12 11L16 20',
    reservoir: 'M5 5.5H19V21H5Z|M5 11C7.3 9.3 9.7 12.7 12 11C14.3 9.3 16.7 12.7 19 11M9 2.5H15M12 2.5V5.5M8.5 17H15.5',
    drip: 'M12 11C10 13.8 8.8 15.3 8.8 17.5A3.2 3.2 0 0 0 15.2 17.5C15.2 15.3 14 13.8 12 11Z|M2.5 4.5H21.5M12 4.5V7.5M5 4.5V8M19 4.5V8',
    tray: 'M4 11H20V14H4ZM12 7C12 4.5 10 3 7.5 3C7.5 5.5 9.5 7 12 7ZM12 7C12 4.5 14 3 16.5 3C16.5 5.5 14.5 7 12 7Z|M5.5 14L7.5 21H16.5L18.5 14M12 11V7',
    // Field visitors and farm mishaps
    ladybug: 'M12 6.5C16.5 6.5 19 10 19 14C19 18.5 16 21.5 12 21.5C8 21.5 5 18.5 5 14C5 10 7.5 6.5 12 6.5Z|M8.3 7.6A3.8 3.8 0 0 1 15.7 7.6M12 6.5V21.5M9 4L7.8 2.3M15 4L16.2 2.3M8.6 12H8.8M15.2 12H15.4M9 17H9.2M14.8 17H15',
    bite: 'M12 3.5C15 3.5 15.5 6 17.5 6.5C20.5 7.5 21 11 19.5 14.5C18 18.5 15 21 12 21C9 21 6 18.5 4.5 14.5C3.5 11 4 8 6.5 6.8C7.2 9 10 9.2 10.8 7.4C12.6 7.2 13 5 12 3.5Z|M8.5 14H8.7M12.5 12H12.7M12.5 16.5H12.7',
    theft: 'M8 3A2.8 4 0 1 1 8 11A2.8 4 0 1 1 8 3ZM16 9.5A2.8 4 0 1 1 16 17.5A2.8 4 0 1 1 16 9.5Z|M6.5 14.5H9.5M14.5 21H17.5',
    meteor: 'M15 11.5A5 5 0 1 1 15 21.5A5 5 0 1 1 15 11.5Z|M10.5 12.5L2.5 2.5M14 9.5L10 3M8.8 16.5L3 11M13.5 15H13.7M17 17.5H17.2',
    siren: 'M6 17.5V13A6 6 0 0 1 18 13V17.5Z|M3.5 21H20.5M12 13V17.5M12 2.5V4.5M3.5 6L5.2 7.5M20.5 6L18.8 7.5',
    // Trade
    supplies: 'M3.5 7.5L12 3L20.5 7.5V16.5L12 21L3.5 16.5Z|M3.5 7.5L12 12L20.5 7.5M12 12V21M7.7 5.3L16.3 9.8',
    seeds: 'M5 2.5H19V21.5H5Z|M5 6.5H19M12 18V12.5M12 14.5C12 12 10.5 10.5 8 10.5C8 13 9.5 14.5 12 14.5M12 13.5C12 11 13.5 9.5 16 9.5C16 12 14.5 13.5 12 13.5',
    upgrade: '|M4.5 12L12 4.5L19.5 12M4.5 19.5L12 12L19.5 19.5',
    sell: 'M3 3H11.5L21 12.5L12.5 21L3 11.5Z|M7.3 7.3H7.7',
    part: 'M4.8 7L2.5 13.5H7.5ZM19.2 7L16.5 13.5H21.5Z|M12 3V20.5M7 20.5H17M4 6.5H20',
    buy: 'M5.7 7H21L18.5 15.5H7.5Z|M2.5 3.5H5L5.7 7M9 19.8H9.2M17 19.8H17.2',
    cash: 'M12 2.5A9.5 9.5 0 1 1 12 21.5A9.5 9.5 0 1 1 12 2.5Z|M15 9C14.5 8 13.4 7.6 12 7.6C10.2 7.6 9 8.4 9 9.8C9 12.8 15 11.2 15 14.2C15 15.6 13.8 16.4 12 16.4C10.5 16.4 9.4 16 8.9 15M12 5.8V18.2',
    buyer: 'M12 3A4.2 4.2 0 1 1 12 11.4A4.2 4.2 0 1 1 12 3ZM3.5 21C3.5 17 7 14.5 12 14.5C17 14.5 20.5 17 20.5 21Z|',
    order: 'M5 4.5H19V21.5H5Z|M8.5 2.5H15.5V6.5H8.5ZM8.5 11.5H15.5M8.5 16H13',
    quality: 'M12 2.5A6.2 6.2 0 1 1 12 14.9A6.2 6.2 0 1 1 12 2.5Z|M8 13.8L6.5 21.5L12 18.5L17.5 21.5L16 13.8',
    // Strains and goals
    breed: '|M7 2.5C7 9 17 9 17 15C17 18 16 20 15.5 21.5M17 2.5C17 9 7 9 7 15C7 18 8 20 8.5 21.5M7.8 5.5H16.2M7.8 18.5H16.2',
    goal: 'M12 2.5A9.5 9.5 0 1 1 12 21.5A9.5 9.5 0 1 1 12 2.5Z|M12 7A5 5 0 1 1 12 17A5 5 0 1 1 12 7M12 11.8V12.2',
    recent: 'M12 2.5A9.5 9.5 0 1 1 12 21.5A9.5 9.5 0 1 1 12 2.5Z|M12 6.5V12L16 14.5',
    // States
    check: '|M4 12.5L9.5 18L20 6.5',
    cross: '|M5.5 5.5L18.5 18.5M18.5 5.5L5.5 18.5',
    done: 'M12 2.5A9.5 9.5 0 1 1 12 21.5A9.5 9.5 0 1 1 12 2.5Z|M7.5 12.5L10.8 15.8L16.5 9',
    ready: 'M12 2.5L14.7 9.3L21.5 12L14.7 14.7L12 21.5L9.3 14.7L2.5 12L9.3 9.3Z|',
    lock: 'M4.5 10.5H19.5V21H4.5Z|M8 10.5V7A4 4 0 0 1 16 7V10.5M12 14.5V17',
    alert: '|M12 4V13.5M12 19.5V19.7',
    warning: 'M12 3L21.5 20.5H2.5Z|M12 9.5V14.5M12 17.5V17.6',
    info: 'M12 2.5A9.5 9.5 0 1 1 12 21.5A9.5 9.5 0 1 1 12 2.5Z|M12 11V16.5M12 7.5V7.6',
    // Sky and seasons
    sun: 'M12 7.5A4.5 4.5 0 1 1 12 16.5A4.5 4.5 0 1 1 12 7.5Z|M12 2.5V4M12 20V21.5M2.5 12H4M20 12H21.5M5.3 5.3L6.4 6.4M17.6 17.6L18.7 18.7M18.7 5.3L17.6 6.4M6.4 17.6L5.3 18.7',
    dawn: 'M6.5 18.5A5.5 5.5 0 0 1 17.5 18.5Z|M2.5 18.5H21.5M12 9.5V3M9 5.5L12 2.5L15 5.5M3.5 11.5L5.5 13M20.5 11.5L18.5 13',
    dusk: 'M6.5 18.5A5.5 5.5 0 0 1 17.5 18.5Z|M2.5 18.5H21.5M12 2.5V9M9 6.5L12 9.5L15 6.5M3.5 11.5L5.5 13M20.5 11.5L18.5 13',
    moon: 'M20 14.5A8.8 8.8 0 1 1 9.5 4A7 7 0 0 0 20 14.5Z|',
    cloud: 'M7 18.5A4.5 4.5 0 0 1 7 9.5A6 6 0 0 1 18 10.2A4.2 4.2 0 0 1 18 18.5Z|',
    rain: 'M7 15.5A4 4 0 0 1 7 7.5A5.5 5.5 0 0 1 17.4 8.2A3.7 3.7 0 0 1 17.5 15.5Z|M8 18.5L7 21.5M12.5 18.5L11.5 21.5M17 18.5L16 21.5',
    blossom: 'M12 9.5C8.5 6 9.5 2.5 12 2.5C14.5 2.5 15.5 6 12 9.5ZM14.3 11.3C15.5 6.5 19.3 6.6 20.5 9C21.5 11.5 18.5 13.5 14.3 11.3ZM13.4 14C18 15.5 18 19 16 20.5C13.5 22 11.5 18.5 13.4 14ZM10.6 14C12.5 18.5 10.5 22 8 20.5C6 19 6 15.5 10.6 14ZM9.7 11.3C5.5 13.5 2.5 11.5 3.5 9C4.7 6.6 8.5 6.5 9.7 11.3Z|M12 9.5A2.5 2.5 0 1 1 12 14.5A2.5 2.5 0 1 1 12 9.5',
    leaf: 'M9 15.5C5 9 10 3.5 20.5 3.5C20.5 14 15.5 19.5 9 15.5Z|M4 20.5L9 15.5L15 9'
};
const iconPaths = {};

// In the colour text is being drawn in, unless given another
function drawMenuIcon(name, cx, cy, size, color = null) {
    const ctx = drawingContext;
    const [shape, lines] = iconPaths[name] = iconPaths[name] || MENU_ICONS[name].split('|').map(d => new Path2D(d));
    ctx.save();
    ctx.translate(cx - size / 2, cy - size / 2);
    ctx.scale(size / 24, size / 24);
    ctx.setLineDash([]);
    ctx.lineWidth = constrain(36 / size, 2.1, 2.7); // Small ones need the weight to be seen
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.strokeStyle = ctx.fillStyle = color ? rgbCss(color) : ctx.fillStyle;
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha = alpha * 0.24;
    ctx.fill(shape);
    ctx.globalAlpha = alpha;
    ctx.stroke(shape);
    ctx.stroke(lines);
    ctx.restore();
}

// The picture for a care action, which is that of the stat it treats
const careIcon = id => ({ pesticide: 'pests', warm: 'frost' }[id] || id || 'check');

// Words with icons in them, as [word, icon name or ''] pairs
const ICON_MARK = /(\[[a-z]+\])/;
function iconRuns(str) {
    return String(str).split(ICON_MARK).filter(Boolean).map(part => {
        const name = ICON_MARK.test(part) && part.slice(1, -1);
        return [part, name && MENU_ICONS[name] ? name : ''];
    });
}

const ICON_EM = 1.2; // Width an icon takes, for the size of the words around it

function wordsWidth(str) {
    if (!String(str).includes('[')) return textWidth(str);
    return iconRuns(str).reduce((sum, [part, icon]) => sum + (icon ? textSize() * ICON_EM : textWidth(part)), 0);
}

function drawWords(str, x, y) {
    if (!String(str).includes('[')) {
        text(str, x, y);
        return;
    }
    const { horizontal, vertical } = textAlign();
    const size = textSize();
    if (horizontal !== LEFT) x -= wordsWidth(str) / (horizontal === CENTER ? 2 : 1);
    textAlign(LEFT, vertical);
    for (let [part, icon] of iconRuns(str)) {
        if (icon) {
            drawMenuIcon(icon, x + size * ICON_EM / 2, y, size * 1.12);
            x += size * ICON_EM;
        } else {
            text(part, x, y);
            x += textWidth(part);
        }
    }
    textAlign(horizontal, vertical);
}

// === BUTTON CLASS ===
class Button {
    // look: a BUTTON_LOOKS name. A label may start or end with an icon: '[store] Store', 'Next [next]'.
    constructor(x, y, w, h, label, action, look = 'secondary', id = label) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        const [, lead, words, tail] = /^(?:\[([a-z]+)\] )?(.*?)(?: \[([a-z]+)\])?$/.exec(label);
        this.label = words;
        this.icon = lead || tail || ''; // A MENU_ICONS name
        this.iconLast = !lead && !!tail;
        this.action = action;
        this.look = look;
        this.id = id; // Stable across frames, for keyboard focus
        this.selected = false; // Active tab or switch
        this.ghost = false;
        this.strain = ''; // The strain it acts on, whose badge sits on its corner
        this.locked = false; // Something has to be done first: marked with a padlock
        this.done = false; // Nothing left to do here: outlined in sage
        this.layout = ''; // 'side', 'row' or 'stack', shared by a group, or found for this button alone
        this.titled = false; // Set in the title font
        this.note = ''; // Second line: a cost, a count, or why it cannot be used
        this.textSize = 0; // Label size shared by a group, or 0 to fit this button alone
        this.suggested = false; // Ringed in brass: what the selected plant needs
        this.dimmed = false; // Looks unavailable, but pressing it explains why
        this.hovered = false;
        this.enabled = true;
    }

    isPressed() {
        return this.enabled && pressed.id === this.id && pressed.state === gameState &&
            (pressed.held ? this.hovered : millis() < pressed.until);
    }

    display() {
        const down = this.isPressed();
        push();
        if (this.ghost) { // Hit area over something already drawn; only hover, press and a hint show
            if (this.suggested) {
                noFill();
                stroke(...UI.brass);
                strokeWeight(4);
                rect(this.x + 1, this.y + 1, this.w - 2, this.h - 2, 9);
            }
            if (this.hovered || down) {
                if (down) fill(...UI.brass, 40);
                else noFill();
                stroke(...UI.brass, down ? 255 : 150);
                strokeWeight(2);
                rect(this.x + 1, this.y + 1, this.w - 2, this.h - 2, 9);
            }
            pop();
            return;
        }

        const look = this.done ? BUTTON_LOOKS.done : !this.enabled ? BUTTON_LOOKS.disabled : this.selected ? BUTTON_LOOKS.selected
            : this.dimmed ? BUTTON_LOOKS.dimmed : BUTTON_LOOKS[this.look];
        const lit = this.enabled && this.hovered && !down;
        const shift = c => down ? c.map(v => v * 0.72) : lit ? c.map(v => min(255, v * 1.12 + 10)) : c;
        const y = this.y + (down ? 2 : 0);
        const h = this.h - 2; // The face sits 2px above its base, and drops onto it when pressed

        noStroke();
        if (this.enabled && !down) {
            fill(0, 0, 0, 120);
            rect(this.x, this.y + 3, this.w, this.h - 3, 9);
        }
        fill(...shift(look.fill));
        stroke(...(lit && !this.selected ? UI.ink : look.edge));
        strokeWeight(look.weight || (lit ? 2 : 1.5));
        if (!this.enabled && !this.done) drawingContext.setLineDash([5, 4]); // Off: a broken edge, whatever its colour
        rect(this.x + 1, y + 1, this.w - 2, h - 2, 8);
        drawingContext.setLineDash([]);
        drawGrain(this.x + 2, y + 2, this.w - 4, h - 4, 7, look.grain || 'spruce');
        if (this.suggested) {
            noFill();
            stroke(...UI.brass);
            strokeWeight(3);
            rect(this.x + 1.5, y + 1.5, this.w - 3, h - 3, 8);
        }

        noStroke();
        fill(...look.ink);
        textFont(UI_FONT);
        textStyle(BOLD);
        textAlign(CENTER, CENTER);
        this.drawLabel(y, h);
        this.drawMarks(y);
        pop();
    }

    // Its state as a symbol on the top right corner, and the strain it acts on at the top left
    drawMarks(y) {
        const m = metrics();
        const state = this.selected ? 'check' : this.locked ? 'lock' : this.suggested ? 'alert' : '';
        if (state) drawStateMark(this.x + this.w, y, state);
        if (this.strain) drawStrainBadge(this.strain, this.x + 7 * m.k, y + 6 * m.k, 20 * m.k);
    }

    // Label size with nothing in its way
    wordSize(h) {
        const m = metrics();
        return this.note ? min(15 * m.k, h * 0.36) : min(h * 0.4, (h > m.btn + 6 ? 19 : 16) * m.k);
    }

    noteSize(h) {
        return min(12 * metrics().k, h * 0.28);
    }

    // The icon and the words are measured apart, so that neither has to make way for the other.
    // side: a large icon beside the label and its note. row: a small one on the label's line, with
    // the words down to no less than 3/4 of their size. stack: above the words, which get the width.
    findLayout(h = this.h - 2) {
        const m = metrics();
        push();
        textFont(UI_FONT);
        textStyle(BOLD);
        const size = this.wordSize(h);
        textSize(size);
        const words = textWidth(this.label);
        textSize(this.noteSize(h));
        const note = this.note ? textWidth(this.note) : 0;
        pop();
        const room = this.wordRoom() - 12;
        if (this.iconSize('side', h) + 6 * m.k + max(words, note) <= room) return 'side';
        const least = max(11, size * 0.75);
        return h < 38 || least * (1.45 + words / size) <= room ? 'row' : 'stack';
    }

    // Width for the icon and words, clear of a strain's badge
    wordRoom() {
        return this.w - (this.strain ? 11 * metrics().k : 0);
    }

    iconSize(layout, h) {
        const m = metrics();
        return layout === 'side' ? min(24 * m.k, h * 0.52) : min((this.note ? 18 : 22) * m.k, h * (this.note ? 0.43 : 0.48));
    }

    drawLabel(y, h) {
        const m = metrics();
        const width = this.wordRoom();
        const cx = this.x + this.w - width / 2;
        const room = width - 10;
        if (this.titled) {
            textFont(TITLE_FONT);
            textStyle(NORMAL);
            fitText(this.label, cx, y + h * (this.note ? 0.36 : 0.5), room, min(h * (this.note ? 0.42 : 0.48), 25 * m.k));
            if (!this.note) return;
            textFont(UI_FONT);
            fitText(this.note, cx, y + h * 0.76, room, min(13 * m.k, h * 0.26));
            return;
        }
        const size = this.textSize || this.wordSize(h);
        const noteStyle = this.look === 'primary' && !this.dimmed ? BOLD : NORMAL;
        const layout = this.icon ? this.layout || this.findLayout(h) : 'plain';
        const tint = !this.enabled || this.dimmed || this.selected || this.look === 'primary' ? null : UI.brass;
        if (layout === 'side') {
            const icon = this.iconSize('side', h), gap = 6 * m.k;
            const most = width - 12 - icon - gap;
            textSize(this.noteSize(h));
            const noteW = this.note ? textWidth(this.note) : 0;
            textSize(size);
            const wordsW = min(most, max(textWidth(this.label), noteW));
            const left = cx - (icon + gap + wordsW) / 2;
            drawMenuIcon(this.icon, this.iconLast ? left + wordsW + gap + icon / 2 : left + icon / 2, y + h / 2, icon, tint);
            const mid = left + wordsW / 2 + (this.iconLast ? 0 : icon + gap);
            fitText(this.label, mid, y + h * (this.note ? 0.33 : 0.5) + (this.note ? 0 : 1), wordsW + 1, size);
            if (!this.note) return;
            textStyle(noteStyle);
            fitText(this.note, mid, y + h * 0.73, wordsW + 1, this.noteSize(h));
        } else if (layout === 'stack') {
            const icon = this.iconSize('stack', h);
            drawMenuIcon(this.icon, cx, y + h * (this.note ? 0.25 : 0.33), icon, tint);
            fitText(this.label, cx, y + h * (this.note ? 0.59 : 0.78), width - 5, this.note ? min(12 * m.k, h * 0.27) : min(12.5 * m.k, h * 0.28));
            if (!this.note) return;
            textStyle(noteStyle);
            fitText(this.note, cx, y + h * 0.84, width - 5, min(11 * m.k, h * 0.24));
        } else {
            const line = y + (this.note ? h * 0.33 : h / 2 + 1);
            const words = layout !== 'row' ? this.label : this.iconLast ? `${this.label} [${this.icon}]` : `[${this.icon}] ${this.label}`;
            if (layout === 'row' && tint) { // Only the icon takes the colour
                textSize(size);
                const s = min(size, max(9, size * (width - 8) / wordsWidth(words) * 0.97));
                textSize(s);
                const w = wordsWidth(words), end = this.iconLast ? 1 : -1;
                drawMenuIcon(this.icon, cx + end * (w - s * ICON_EM) / 2, line, s * 1.12, tint);
                fitText(this.label, cx - end * (s * ICON_EM + textWidth(' ')) / 2, line, width - 8 - s * ICON_EM - textWidth(' '), s);
            } else fitText(words, cx, line, width - 8, size);
            if (!this.note) return;
            textStyle(noteStyle);
            fitText(this.note, cx, y + h * 0.73, width - 5, this.noteSize(h));
        }
    }

    isClicked(mx, my) {
        return this.enabled && mx > this.x && mx < this.x + this.w && 
               my > this.y && my < this.y + this.h;
    }

    checkHover(mx, my) {
        this.hovered = mx > this.x && mx < this.x + this.w && 
                      my > this.y && my < this.y + this.h;
    }
}

// A small disc on the top right corner of a button or card: 'check' for selected, 'lock' or 'alert'
function drawStateMark(right, top, state) {
    const size = 15 * metrics().k;
    const tint = state === 'lock' ? UI.soft : UI.brass;
    const x = right - size * 0.4, y = top + size * 0.36;
    push();
    fill(...UI.bg);
    stroke(...tint);
    strokeWeight(1.5);
    ellipse(x, y, size, size);
    drawMenuIcon(state, x, y, size * 0.62, tint);
    pop();
}

// Buttons side by side get one layout: the roomiest that all of them have the space for
function matchButtons(group) {
    const found = group.filter(btn => btn.icon).map(btn => btn.findLayout());
    const layout = ['stack', 'row', 'side'].find(name => found.includes(name)) || '';
    push();
    textFont(UI_FONT);
    textStyle(BOLD);
    textSize(10);
    const size = min(...group.map(btn => min(btn.wordSize(btn.h - 2), (btn.wordRoom() - (btn.selected ? 16 : 8)) / (textWidth(btn.label) / 10 + (btn.icon ? 1.45 : 0)) * 0.97)));
    pop();
    for (let btn of group) {
        btn.layout = layout;
        if (layout === 'row') btn.textSize = max(9, size); // One size for them all, set by the longest
    }
    return group;
}

// === AUDIO FUNCTIONS ===
function loadAudio() {
    try {
        audioLoaded = !!getAudioContext();
    } catch (e) {
        console.log('Audio unavailable:', e);
    }
}

// Browsers keep audio suspended until a user gesture; call from input handlers
function resumeAudio() {
    if (typeof userStartAudio === 'function' && getAudioContext().state !== 'running') userStartAudio();
}

// === SOUND CUES AND AMBIENCE ===
// Clips are in assets/audio, whose README says where they come from. Loading them never holds
// anything up, and a clip that is missing is simply not heard.
const CLIP_ROOT = 'assets/audio/';

// gain: balance between cues, before the player's volume. duck: ambience steps back for it.
// hush: so does music.
// tone: a plain beep if the clip is missing, for cues that answer a press.
// ui: answers a press that has no sound of its own. See playButtonSFX.
// care: looking after plants, pressed over and over. One is heard at a time, and quick repeats are softer.
// waits: news that lets the sound of what it came from finish. lands: seconds that takes, for a cue with a longer one.
const CUES = {
    click: { gain: 0.36, tone: 400, ui: true }, // Ordinary buttons
    tab: { gain: 0.27, tone: 900, ui: true }, // Tabs and pages
    close: { gain: 0.31, tone: 260, ui: true }, // Back, Cancel, Resume, and messages put away
    confirm: { gain: 0.6, tone: 392, ui: true }, // Something that matters went through
    lab: { gain: 0.32, tone: 523, ui: true }, // Choices in the Genetics Lab
    notice: { gain: 0.3, tone: 600 },
    reject: { gain: 0.6, tone: 180 },
    water: { gain: 0.35, care: true },
    scoop: { gain: 0.36, care: true }, // Feeding N
    granules: { gain: 0.42, care: true }, // P
    mix: { gain: 0.34, care: true }, // K
    spray: { gain: 0.36, care: true },
    fill: { gain: 0.34, care: true },
    snip: { gain: 0.8 },
    sale: { gain: 0.45, lands: 0.8 }, // Money in: a sale, or the last of a buyer's job
    contract: { gain: 0.26, waits: true, lands: 0.6 }, // Work that was not there before. See updateContracts
    achievement: { gain: 0.5, duck: true, hush: true, waits: true, lands: 1.1 },
    ice: { gain: 0.65, duck: true, hush: true }
};
const CUE_GAP = 0.06; // Seconds before the same cue can start again
const CARE_GAP = 0.7; // A care cue within this of the last one is softer
const CARE_SOFTER = 0.7;
const CUE_LANDS = 0.3; // For a cue that does not say

// secs: length of the loop inside its clip, which repeats LOOP_LEAD seconds more at either end
const LOOPS = {
    rain: { gain: 1.1, secs: 12 },
    blizzard: { gain: 1.2, secs: 16 },
    field: { gain: 0.6, secs: 20 },
    fan: { gain: 0.15, secs: 8, indoor: true } // Hardly more than a presence, under everything
};
const LOOP_LEAD = 0.25;

const clips = {}; // name -> decoded audio
const cueLast = {}; // name -> { at, stop } of its latest start
let cueClear = 0; // When news may be heard
let cuesWaiting = []; // News that is waiting for that, each at most once
const loopVoices = {}; // name -> { source, gain } while audible
let duckUntil = 0;
let sceneLevel = 0; // 0..1, how much of the outdoors is heard
let barnLevel = 0; // And of the barn
let ambiencePreview = 0; // Until when Settings plays the ambience, so its volume can be judged

function fetchAudio(url) {
    return fetch(url)
        .then(response => {
            if (!response.ok) throw new Error(response.status);
            return response.arrayBuffer();
        })
        .then(data => new Promise((done, failed) => {
            // Older browsers only call back; newer ones also return a promise that rejects
            const decoding = getAudioContext().decodeAudioData(data, done, failed);
            if (decoding) decoding.catch(failed);
        }));
}

function loadClips() {
    if (!audioLoaded) return;
    for (let name of [...Object.keys(CUES), ...Object.keys(DAWN_CUES), ...Object.keys(BARN_CUES), ...Object.keys(SCENE_SOUNDS), ...Object.keys(LOOPS)]) {
        fetchAudio(`${CLIP_ROOT}${name}.mp3`)
            .then(audio => { clips[name] = audio; })
            .catch(error => console.log(`Sound ${name} unavailable:`, error && error.message));
    }
}

// The context, once a user gesture has started it. Until then nothing may be scheduled:
// sounds would pile up and all play at the first press.
function liveAudio() {
    if (!audioLoaded) return null;
    const ctx = getAudioContext();
    return ctx.state === 'running' ? ctx : null;
}

// p5's own output, so its limiter covers every sound together
function audioOut(ctx) {
    return (p5.soundOut && p5.soundOut.input) || ctx.destination;
}

// One press makes one sound, chosen once its action is over: a cue of the action's own (water, a feed,
// spray, fill, snip, sale, achievement, contract, reject) is played at once and is the only one. Otherwise confirm comes
// before a message's notice, and that before the other button sounds, where the last asked for counts.
let pressCue = null; // { ui, notice, own } while a control's action runs

function pressSounds(action) {
    const cues = pressCue = { ui: null, notice: false, own: false };
    try {
        action();
    } finally {
        pressCue = null;
    }
    if (cues.own) return;
    if (cues.notice && cues.ui !== 'confirm') playCue('notice');
    else if (cues.ui) playCue(cues.ui);
}

// Play a one-shot. Call it once per event, where the event happens.
function playCue(name) {
    if (pressCue) {
        if (CUES[name].ui) pressCue.ui = name;
        else if (name === 'notice') pressCue.notice = true;
        else pressCue.own = true;
        if (CUES[name].ui || name === 'notice') return; // Waits for the action to finish
    }
    const ctx = audioSettings.sfxEnabled && audioSettings.sfxVolume > 0 && !document.hidden && liveAudio();
    if (!ctx) return;
    const cue = CUES[name];
    const now = ctx.currentTime;
    const since = other => cueLast[other] ? now - cueLast[other].at : Infinity;
    if (since(name) < CUE_GAP) return;
    if (cue.waits && now < cueClear) {
        if (!cuesWaiting.includes(name)) cuesWaiting.push(name);
        return;
    }
    const recent = Object.keys(CUES).filter(other => since(other) < CUE_GAP);
    const played = recent.some(other => !CUES[other].ui);
    if (played && (cue.ui || name === 'notice')) return; // The event has already been heard
    for (let other of recent) if (CUES[other].ui || other === 'notice') cueLast[other].stop(); // It gives way to what came of it
    if (cueLast[name]) cueLast[name].stop(); // Quick repeats restart the sound instead of piling up
    let softer = 1;
    if (cue.care) {
        for (let other in cueLast) {
            if (!CUES[other].care) continue;
            if (since(other) < CARE_GAP) softer = CARE_SOFTER;
            if (other !== name) cueLast[other].stop();
        }
    }

    const gain = ctx.createGain();
    gain.gain.value = cue.gain * softer * audioSettings.sfxVolume;
    gain.connect(audioOut(ctx));
    let source;
    let length;
    if (clips[name]) {
        source = ctx.createBufferSource();
        source.buffer = clips[name];
        length = clips[name].duration;
    } else if (cue.tone) {
        source = ctx.createOscillator();
        source.frequency.value = cue.tone;
        gain.gain.value *= 0.5;
        length = 0.1;
        gain.gain.setTargetAtTime(0, now + 0.05, 0.015);
    } else return;
    source.connect(gain);
    source.onended = () => gain.disconnect();
    source.start();
    if (!clips[name]) source.stop(now + 0.15);
    if (cue.duck) duckUntil = now + length;
    if (cue.hush) duckMusic(now + length);
    if (!cue.ui && name !== 'notice') cueClear = now + (cue.lands || CUE_LANDS);
    cueLast[name] = {
        at: now,
        stop: () => {
            gain.gain.cancelScheduledValues(0);
            gain.gain.setTargetAtTime(0, ctx.currentTime, 0.008);
            try { source.stop(ctx.currentTime + 0.05); } catch (e) { /* Already over */ }
        }
    };
}

// Called every frame: the next piece of news, once what came before it has been heard
function updateCues() {
    if (!cuesWaiting.length) return;
    const ctx = liveAudio();
    if (!ctx || !audioSettings.sfxEnabled) cuesWaiting = [];
    else if (ctx.currentTime >= cueClear) playCue(cuesWaiting.shift());
}

// The sound of a press by what it means: click, tab, close, confirm or lab
function playButtonSFX(kind = 'click') {
    playCue(kind);
}

// How loud each loop should be, 0..1, from the weather on screen
function ambienceMix() {
    const rain = air ? air.rain : 0;
    // Light snow at either end of a frost is quiet; full snowfall brings the blizzard
    const blizzard = air ? smooth01((air.frost - 0.35) / 0.65) : 0;
    const wet = min(1, rain / 0.3) * (0.55 + 0.45 * rain);
    // Gusts are strongest when the snow slants most
    return { rain: wet, blizzard: blizzard * (0.85 + 0.15 * sin(airTime * 0.35)), field: 1 - max(min(1, rain / 0.6), blizzard), fan: 1 };
}

// Called every frame. Ambience belongs to the place the player is in: full there, lower on screens
// that cover it while time runs, and silent when paused or in the menus. A menu whose music could not
// be had gets the quiet field instead. A scene without its score keeps the ambience it opened over.
function updateAmbience() {
    const preview = gameState === 'settings' && millis() < ambiencePreview;
    const inScene = gameState === 'scene' && !!scene;
    const place = inScene ? scene.back : gameState;
    const open = !document.hidden && (inScene ? !scoreHeard() : !gamePaused);
    const playing = open && PLAY_STATES.includes(place) ? (gameState === 'growing' ? 1 : 0.5) : 0;
    const calm = open && !PLAY_STATES.includes(place) && (inScene || musicMissing());
    const step = min(deltaTime, 100) / 700;
    const towards = (level, want) => want > level ? min(want, level + step) : max(want, level - step);
    sceneLevel = towards(sceneLevel, preview ? 1 : calm ? 0.6 : growLocation === 'outdoor' ? playing : 0);
    barnLevel = towards(barnLevel, growLocation === 'indoor' ? playing : 0);
    updateBarnCue();

    const ctx = liveAudio();
    if (!ctx) return;
    const mix = calm || (preview && growLocation !== 'outdoor') ? { rain: 0, blizzard: 0, field: 1, fan: 1 } : ambienceMix();
    const duck = ctx.currentTime < duckUntil ? 0.45 : 1;
    for (let name in LOOPS) {
        const level = mix[name] * (LOOPS[name].indoor ? barnLevel : sceneLevel) * audioSettings.ambienceVolume;
        let voice = loopVoices[name];
        if (level <= 0) {
            if (voice) stopLoop(name, ctx);
            continue;
        }
        if (!clips[name]) continue;
        if (!voice) {
            const source = ctx.createBufferSource();
            const gain = ctx.createGain();
            gain.gain.value = 0;
            source.buffer = clips[name];
            source.loop = true;
            source.loopStart = LOOP_LEAD / 2;
            source.loopEnd = source.loopStart + LOOPS[name].secs;
            source.connect(gain);
            gain.connect(audioOut(ctx));
            source.onended = () => gain.disconnect();
            source.start(0, source.loopStart);
            voice = loopVoices[name] = { source, gain: gain.gain, sent: 0 };
        }
        const gain = level * LOOPS[name].gain * duck;
        if (abs(gain - voice.sent) < 0.004) continue;
        voice.gain.setTargetAtTime(gain, ctx.currentTime, 0.12);
        voice.sent = gain;
    }
}

function stopLoop(name, ctx) {
    const { source, gain } = loopVoices[name];
    gain.cancelScheduledValues(0);
    gain.setTargetAtTime(0, ctx.currentTime, 0.06);
    source.stop(ctx.currentTime + 0.4);
    delete loopVoices[name];
}

// Frames stop in a background tab, so the ambience is let go here. It fades back in on return.
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    sceneLevel = barnLevel = 0;
    cuesWaiting = [];
    stopBarnCue();
    for (let name in loopVoices) stopLoop(name, getAudioContext());
});

// === BARN SOUNDS ===
// The cat and the mouse, one sound at a time and only now and then. Like the dawn sounds they are part
// of the ambience: its volume sets their level, and turning Sounds off silences them.
const BARN_CUES = {
    paws: { gain: 0.34 },
    rustle: { gain: 0.14 },
    chirp: { gain: 0.12 },
    purr: { gain: 0.28 }
};
const BARN_CUE_REST = 5; // Seconds between any two
const CARE_REST = 1.2; // And after any sound that tells the player something
let barnVoice = null; // { name, source, gain, sent } while one is heard
let barnHeard = -Infinity;

const barnCueLevel = name => audioSettings.sfxEnabled && audioSettings.sfxVolume > 0 && gameState === 'growing' && !gamePaused
    ? BARN_CUES[name].gain * audioSettings.ambienceVolume * barnLevel : 0;

function playBarnCue(name) {
    const ctx = !document.hidden && liveAudio();
    const level = barnCueLevel(name);
    if (!ctx || !clips[name] || level <= 0 || barnVoice) return;
    const now = ctx.currentTime;
    if (now - barnHeard < BARN_CUE_REST || Object.values(cueLast).some(({ at }) => now - at < CARE_REST)) return;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = level;
    source.buffer = clips[name];
    source.connect(gain);
    gain.connect(audioOut(ctx));
    const voice = barnVoice = { name, source, gain: gain.gain, sent: level };
    source.onended = () => {
        gain.disconnect();
        if (barnVoice === voice) barnVoice = null;
    };
    source.start();
    barnHeard = now;
}

// Called every frame. It follows the settings, gives way to other sounds and ends with the scene.
function updateBarnCue() {
    if (!barnVoice) return;
    const now = getAudioContext().currentTime;
    const level = barnCueLevel(barnVoice.name);
    if (level <= 0) return stopBarnCue();
    const to = level * (Object.values(cueLast).some(({ at }) => now - at < CARE_REST) ? 0.3 : 1);
    if (abs(to - barnVoice.sent) < 0.004) return;
    barnVoice.gain.setTargetAtTime(to, now, 0.05);
    barnVoice.sent = to;
}

function stopBarnCue() {
    if (!barnVoice) return;
    const { source, gain } = barnVoice;
    const { currentTime } = getAudioContext();
    barnVoice = null;
    gain.cancelScheduledValues(0);
    gain.setTargetAtTime(0, currentTime, 0.06);
    source.stop(currentTime + 0.4);
}

// === SCENE SOUNDS ===
// What is heard of the pictures in the story's scenes, under the score. A card names its own: see SCENES.
// They are sounds, so Settings' Sounds switch and volume are theirs. Nothing is ever scheduled ahead: each
// starts on the frame it is due, and only while its scene is open, so leaving a scene cancels the rest.
// secs: it goes round for as long as the cards ask for it, see LOOPS. ends: seconds it takes to die away
// when they stop. gain: quiet, 5 to 12 dB under the score at the usual volumes. hush: the music steps back for that many seconds.
const SCENE_SOUNDS = {
    carton: { gain: 0.3 },
    vent: { gain: 0.36, secs: 6, ends: 0.25 },
    crickets: { gain: 0.3, secs: 8, ends: 0.05 }, // They stop together, as crickets do
    impact: { gain: 0.43, hush: 1.3 },
    gravel: { gain: 0.24 },
    cardoor: { gain: 0.48 },
    dossier: { gain: 0.5 }
};
const SCENE_SOUND_LATE = 400; // Milliseconds after which one that was due is let go, as on coming back to the page
let sceneVoices = []; // { name, scene, bed, source, gain, sent } while heard

const sceneSoundLevel = name => audioSettings.sfxEnabled ? SCENE_SOUNDS[name].gain * audioSettings.sfxVolume : 0;

function playSceneSound(name, bed = false) {
    const ctx = !document.hidden && liveAudio();
    const level = sceneSoundLevel(name);
    if (!ctx || !clips[name] || level <= 0) return;
    const { secs, hush } = SCENE_SOUNDS[name];
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = bed ? 0 : level;
    if (bed) gain.gain.setTargetAtTime(level, ctx.currentTime, 0.25);
    source.buffer = clips[name];
    if (bed) Object.assign(source, { loop: true, loopStart: LOOP_LEAD / 2, loopEnd: LOOP_LEAD / 2 + secs });
    source.connect(gain);
    gain.connect(audioOut(ctx));
    const voice = { name, scene, bed, source, gain: gain.gain, sent: level };
    source.onended = () => {
        gain.disconnect();
        sceneVoices = sceneVoices.filter(other => other !== voice);
    };
    source.start(0, bed ? source.loopStart : 0);
    sceneVoices.push(voice);
    if (hush) duckMusic(ctx.currentTime + hush);
}

function stopSceneSound(voice, ends = 0.05) {
    const { currentTime } = getAudioContext();
    sceneVoices = sceneVoices.filter(other => other !== voice);
    voice.gain.cancelScheduledValues(0);
    voice.gain.setTargetAtTime(0, currentTime, ends);
    voice.source.stop(currentTime + ends * 6);
    if (SCENE_SOUNDS[voice.name].hush) musicDuckUntil = 0;
}

// Called every frame
function updateSceneSounds() {
    const open = gameState === 'scene' && !document.hidden ? scene : null;
    const { bed, beats = [] } = open ? shownCard(open) : {};
    const since = open ? millis() - open.shownAt : 0;
    for (let voice of sceneVoices) {
        const level = sceneSoundLevel(voice.name);
        if (voice.scene !== open || level <= 0) stopSceneSound(voice);
        else if (voice.bed && voice.name !== bed) stopSceneSound(voice, SCENE_SOUNDS[voice.name].ends);
        else if (voice.sent !== level) {
            voice.gain.setTargetAtTime(level, getAudioContext().currentTime, 0.05);
            voice.sent = level;
        }
    }
    if (!open) return;
    if (bed && since >= 0 && !sceneVoices.some(voice => voice.bed)) playSceneSound(bed, true);
    while (open.beat < beats.length && since >= beats[open.beat][1]) {
        const [name, at] = beats[open.beat++];
        if (since - at < SCENE_SOUND_LATE) playSceneSound(name);
    }
}

// Frames stop in a background tab. Coming back, a bed begins again and a beat that has gone by does not.
document.addEventListener('visibilitychange', () => {
    if (document.hidden) for (let voice of sceneVoices) stopSceneSound(voice);
});

// === DAWN SOUNDS ===
// Now and then a sunrise over the player's field has a sound of its own, or none. They are part of
// the ambience: its volume sets their level, and turning Sounds off silences them.
// gain: at the usual volumes, 10 to 14 dB under the music. chance: weights, beside DAWN_SILENCE. rest: sunrises before that one may be heard again.
const DAWN_CUES = {
    songbirds: { gain: 0.18, chance: 30 },
    dove: { gain: 0.19, chance: 20 },
    grass: { gain: 0.37, chance: 20 },
    rooster: { gain: 0.14, chance: 5, rest: 12 } // Five minutes
};
const DAWN_SILENCE = 25;
const DAWN_REST = 2; // Quiet sunrises after any of them
const HEAVY_RAIN = 0.55; // Rain intensity from here on drowns them out
const DAWN_ALERT_SECS = 3; // An important sound this recent has the morning to itself

// Counted in sunrises over the field, for this visit only. A visit starts as if one had just been
// heard, so reloading never brings a sound back early.
const dawnMemory = { rest: DAWN_REST, last: null, rests: { rooster: DAWN_CUES.rooster.rest } };
let dawnRoll = Math.random; // Not random(), which the weather draws from
let dawnVoice = null; // { name, source, gain, sent } while one is heard
let shownDawn = null; // Sunrises so far, or null to take the next frame as it is

// What this sunrise sounds like: a DAWN_CUES name, or null for silence. roll is 0..1.
function pickDawnCue(memory, { blocked, wet }, roll) {
    if (blocked || memory.rest > 0) return null;
    const open = Object.keys(DAWN_CUES).filter(name => name !== memory.last && !(memory.rests[name] > 0));
    const silence = DAWN_SILENCE * (wet ? 5 : 1);
    let at = roll * open.reduce((sum, name) => sum + DAWN_CUES[name].chance, silence) - silence;
    if (at < 0) return null;
    return open.find(name => (at -= DAWN_CUES[name].chance) < 0) || null;
}

function heardDawnCue(memory, name) {
    memory.rest = DAWN_REST;
    memory.last = name;
    if (DAWN_CUES[name].rest) memory.rests[name] = DAWN_CUES[name].rest;
}

// One sunrise has gone by
function restDawnCues(memory) {
    memory.rest = max(0, memory.rest - 1);
    for (let name in memory.rests) memory.rests[name] = max(0, memory.rests[name] - 1);
}

// Snow, heavy rain, or something the player has to notice
function dawnConditions(now) {
    const { current, rainIntensity } = weather;
    const alert = notifications.some(n => ['error', 'warning', 'achievement'].includes(n.type)) ||
        ['ice', 'achievement', 'reject'].some(name => cueLast[name] && now - cueLast[name].at < DAWN_ALERT_SECS);
    return {
        blocked: alert || current === 'frost' || (current === 'rainy' && rainIntensity >= HEAVY_RAIN),
        wet: current === 'rainy'
    };
}

const dawnLevel = name => audioSettings.sfxEnabled && audioSettings.sfxVolume > 0
    ? DAWN_CUES[name].gain * audioSettings.ambienceVolume * sceneLevel : 0;

// Called every frame. A sunrise counts only if the frame before it was in the field too, so one
// passed over by Continue, a pause, the background or a move is never made up for.
function updateDawn() {
    const inField = !document.hidden && !gamePaused && growLocation === 'outdoor' && PLAY_STATES.includes(gameState);
    if (!inField) {
        stopDawnCue();
        shownDawn = null;
        return;
    }
    const dawn = floor(dayNightCycle / TWO_PI);
    const risen = shownDawn !== null && dawn > shownDawn;
    shownDawn = dawn;
    if (dawnVoice) {
        const level = dawnLevel(dawnVoice.name);
        if (abs(level - dawnVoice.sent) > 0.004 || (!level && dawnVoice.sent)) {
            dawnVoice.gain.setTargetAtTime(level, getAudioContext().currentTime, 0.05);
            dawnVoice.sent = level;
        }
    }
    if (!risen) return;

    const ctx = liveAudio();
    const name = ctx && pickDawnCue(dawnMemory, dawnConditions(ctx.currentTime), dawnRoll());
    restDawnCues(dawnMemory);
    if (name && startDawnCue(name, ctx)) heardDawnCue(dawnMemory, name);
}

function startDawnCue(name, ctx) {
    const level = dawnLevel(name);
    if (!clips[name] || level <= 0) return false;
    stopDawnCue();
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = level;
    source.buffer = clips[name];
    source.connect(gain);
    gain.connect(audioOut(ctx));
    const voice = dawnVoice = { name, source, gain: gain.gain, sent: level };
    source.onended = () => {
        gain.disconnect();
        if (dawnVoice === voice) dawnVoice = null;
    };
    source.start();
    return true;
}

function stopDawnCue() {
    if (!dawnVoice) return;
    const { source, gain } = dawnVoice;
    const { currentTime } = getAudioContext();
    dawnVoice = null;
    gain.cancelScheduledValues(0);
    gain.setTargetAtTime(0, currentTime, 0.06);
    source.stop(currentTime + 0.4);
}

// Frames stop in a background tab, so this one is let go here
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    stopDawnCue();
    shownDawn = null;
});

// === HAPTICS ===
const HAPTICS = { // Milliseconds on, off, on... A higher rank may interrupt a lower one.
    tap: { rank: -1, pattern: [10] },
    success: { rank: 0, pattern: [25] },
    snip: { rank: 0, pattern: [18], gap: 60 }, // Several in a row are all felt
    reject: { rank: 1, pattern: [45, 60, 45] },
    achievement: { rank: 2, pattern: [25, 50, 25, 50, 80] }
};
const HAPTIC_GAP_MS = 250;
let lastHaptic = { at: -Infinity, rank: 0 };

function hapticsSupported() {
    return typeof navigator.vibrate === 'function';
}

function buzz(kind) {
    if (!audioSettings.hapticsEnabled || !hapticsSupported() || document.hidden) return;
    const { rank, pattern, gap = HAPTIC_GAP_MS } = HAPTICS[kind];
    const now = performance.now();
    if (now - lastHaptic.at < gap && rank <= lastHaptic.rank) return;
    lastHaptic = { at: now, rank };
    try {
        navigator.vibrate(pattern);
    } catch (e) { /* Blocked by the browser: play on without it */ }
}

// A successful action: its sound and a short pulse
function actionDone(cue) {
    if (cue) playCue(cue);
    buzz('success');
}

// === SOUND PREFERENCES ===
// Kept apart from the save, so that a mute survives a reload without saving the game.
// Saves still carry them, for players who have no preferences stored yet.
const AUDIO_KEY = 'cannaCultivatorAudio';

// Fill in or repair preferences from storage. Before there was an ambience volume, turning
// sound effects off asked for silence, so that still holds.
function cleanAudioSettings(saved) {
    const clean = { ...AUDIO_DEFAULTS };
    if (!saved || typeof saved !== 'object') return clean;
    if (saved.sfxEnabled === false) clean.ambienceVolume = 0;
    for (let key in clean) {
        if (typeof saved[key] !== typeof clean[key] || Number.isNaN(saved[key])) continue;
        clean[key] = typeof clean[key] === 'number' ? constrain(saved[key], 0, 1) : saved[key];
    }
    return clean;
}

function storedAudioSettings() {
    try {
        return JSON.parse(localStorage.getItem(AUDIO_KEY));
    } catch (e) {
        return null;
    }
}

function restoreAudioSettings(save) {
    audioSettings = cleanAudioSettings(storedAudioSettings() || (save && save.audioSettings));
}

function storeAudioSettings() {
    try {
        localStorage.setItem(AUDIO_KEY, JSON.stringify(audioSettings));
    } catch (e) { /* Storage blocked: the change lasts until reload */ }
}

// === MUSIC ===
// The screen and the weather decide the track, looked at afresh every frame, so nothing else has
// to start or stop music. Tracks are fetched when first wanted. The one playing carries on until
// the next is ready, then they cross over, and a track that comes back goes on from where it was.
//
// loop: seconds [from, to]. Every file ends in a fade or silence, so these are bar lines where the
// music on both sides matches. Anything before the first is an intro, heard once.
// blend: seconds over which the end of a loop crosses into its start, where the two are alike but not the same.
// If a file cannot be had there is no music in its place, only the ambience. See musicMissing().
const MUSIC = {
    title: { file: 'assets/music/main-menu.mp3', loop: [6.6, 71.4642], gain: 1 }, // Golden Sunrise. gain: evens out loudness
    menus: { file: 'assets/music/in-game-menus.mp3', loop: [39.96, 231.96], gain: 1 }, // Genome Sequence
    day: { file: 'assets/music/daytime.mp3', loop: [8.2, 206.8208], gain: 1 }, // Sunlit Drift, at night too
    rain: { file: 'assets/music/rain.mp3', loop: [14.72, 142.72], gain: 1 }, // Rainy Dub
    frost: { file: 'assets/music/frost.mp3', loop: [34.06, 140.7267], gain: 1 }, // Frosty Dub. Snow too: it falls only in a frost
    // The scores of the story's scenes, by the scene's cue. One plays from its start when the scene opens, on
    // through all its cards and answers, and round again if the player takes their time.
    'score-prologue': { file: 'assets/music/story/scene-prologue.mp3', loop: [2.08, 26.0739], blend: 0.4, gain: 1 }, // Gentle Earth
    'score-first-shift': { file: 'assets/music/story/scene-first-shift.mp3', loop: [1.24, 28.6753], blend: 0.5, gain: 1 }, // Morning Table
    'score-clue-carton': { file: 'assets/music/story/scene-half-price.mp3', loop: [5.37, 30.9708], gain: 1 }, // Smokeshop Counter
    'score-clue-nina': { file: 'assets/music/story/scene-nina-fridays.mp3', loop: [2.9, 32.4179], gain: 1 }, // Cold Storage
    'score-clue-trent': { file: 'assets/music/story/scene-trent-arithmetic.mp3', loop: [1.47, 21.1041], blend: 0.5, gain: 1 }, // Cost Deficit
    'score-warehouse': { file: 'assets/music/story/scene-third-wave.mp3', loop: [3.31, 32.11], blend: 0.5, gain: 1 }, // Rival Ledger
    'score-comeback': { file: 'assets/music/story/scene-back-at-gate.mp3', loop: [6.01, 27.3407], gain: 1 }, // Return To Earl’s
    'score-meteor-night': { file: 'assets/music/story/scene-meteor-night.mp3', loop: [13.08, 37.0707], blend: 0.8, gain: 1 }, // Night Walk
    'score-meteor-sprout': { file: 'assets/music/story/scene-meteor-night.mp3', loop: [13.08, 37.0707], blend: 0.8, gain: 1 }, // Night Walk, the same night
    'score-mrs-gray': { file: 'assets/music/story/scene-gray-dossier.mp3', loop: [1.23, 31.2266], blend: 0.8, gain: 1 }, // Twilight Dossier
    'score-epilogue': { file: 'assets/music/story/scene-epilogue.mp3', loop: [7.88, 33.1425], gain: 1 } // Homecoming Relief
};
const MUSIC_SETTLE_MS = 120; // A change must last this long, so passing through a screen changes nothing
const MUSIC_HOLD_MS = 45000; // Weather passes in seconds, so a field track is heard at least this long before another
const MUSIC_BACK_MS = 15000; // And at least this long after coming back to it
const MUSIC_TURN_MS = 4000; // Then the weather must have turned for this long, so a passing change leaves the track alone
const FIELD_MUSIC = ['day', 'rain', 'frost'];
// Seconds a level takes to change
const MUSIC_HANDOFF = 0.5; // From one screen's track to another's, or to the ambience alone
const MUSIC_DRIFT = 3; // As the weather turns
const MUSIC_DIM = 0.35; // For a pause, or the end of one
const MUSIC_PAUSED = 0.45; // Level of the field's music while paused
const MUSIC_KEEP_SECS = 525; // Decoded music held in memory, about 23 MB a minute: enough for the store's, the field's and a scene's together
const MUSIC_RETRY_MS = 60000; // Before asking again for a file that failed

const musicFiles = {}; // name -> { audio, used, loading, failedAt }
// name -> { source, gain, from, at, endAt, ramp } while audible. Never two of one track.
// ramp: { low, to, began, secs }, the level's last change
const musicVoices = {};
const musicSpot = {}; // name -> seconds, where it left off
let musicWant = null; // What the game calls for now
let musicWantAt = 0;
let musicPlace = null; // What the place calls for, whatever scene is open over it
let musicNow = null; // What is playing
let fieldTrack = null; // { name, place, heard, turned: milliseconds } the field's choice, kept while the player is in the store or a menu
let musicBus = null; // Volume and ducking, for all tracks together
let musicLevel = -1; // Last sent to musicBus
let musicDuckUntil = 0;

function fieldMusic() {
    if (growLocation === 'outdoor') {
        if (weather.current === 'frost') return 'frost';
        if (weather.current === 'rainy') return 'rain';
    }
    return 'day';
}

// The field's track, held long enough to be music. The weather can turn within seconds, and a visit to the
// store must not change what the player comes back to.
function heldFieldMusic() {
    const suits = fieldMusic();
    if (!fieldTrack || fieldTrack.place !== growLocation || (fieldTrack.heard >= MUSIC_HOLD_MS && fieldTrack.turned >= MUSIC_TURN_MS)) {
        fieldTrack = { name: suits, place: growLocation, heard: 0, turned: 0 };
    }
    return fieldTrack.name;
}

function musicForScreen() {
    if (gameState === 'scene' && MUSIC[sceneCue()]) return sceneCue();
    if (sceneExit && openingScene()) return musicWant; // Another scene follows, and its score takes over from this one's
    return musicPlace = musicForPlace(gameState === 'scene' && scene ? scene.back : gameState);
}

function musicForPlace(screen) {
    if (screen === 'openingCredits') return null; // The intro has its own sound
    // Time holds while paused, and so does the track
    if (['growing', 'seedSelect', 'paused', 'photo', 'trim'].includes(screen)) return heldFieldMusic();
    if (screen === 'titleScreen') {
        fieldTrack = null; // The next game chooses afresh
        return 'title';
    }
    if (['modeSelect', 'strainSelect', 'strainList', 'hybridization', 'shop'].includes(screen)) {
        if (fieldTrack) fieldTrack.heard = min(fieldTrack.heard, MUSIC_HOLD_MS - MUSIC_BACK_MS);
        return 'menus';
    }
    return musicPlace; // Settings and the like keep what they were opened over
}

// Whether a scene has its score, as far as anyone can tell. One that is still on its way counts.
function scoreHeard() {
    return audioSettings.musicEnabled && audioSettings.musicVolume > 0 && !musicMissing();
}

// A score that is sure to be wanted soon, so that it is there when its scene opens
function scoreAhead() {
    if (gameState === 'scene' && scene && !scene.replay && scene.cue === 'score-prologue') return 'score-first-shift';
    return ['strainSelect', 'locationSelect'].includes(gameState) && storyPick === 'story' ? 'score-prologue' : null;
}

// Whether name can play. Asks for its file if not.
function readyMusic(name) {
    if (!musicFiles[name] || !musicFiles[name].audio) loadMusic(name);
    return !!musicFiles[name].audio;
}

// The track this screen calls for could not be fetched or decoded. It is asked for again now and then.
function musicMissing() {
    const file = audioSettings.musicEnabled && musicFiles[musicWant];
    return !!file && !file.audio && !!file.failedAt;
}

function loadMusic(name) {
    const file = musicFiles[name] = musicFiles[name] || {};
    if (file.audio || file.loading || (file.failedAt && performance.now() - file.failedAt < MUSIC_RETRY_MS)) return;
    file.loading = true;
    fetchAudio(MUSIC[name].file).then(audio => {
        blendLoop(audio, MUSIC[name]);
        Object.assign(file, { audio, used: performance.now(), failedAt: 0 });
    }).catch(error => {
        file.failedAt = performance.now();
        console.log(`Music ${name} unavailable:`, error && error.message);
    }).then(() => { file.loading = false; });
}

// Ease the last moment before the loop's end into what comes just before its start, so that the
// jump back joins up exactly. Two sides that are not the same music keep their loudness by crossing
// as tracks do.
function blendLoop(audio, { loop: [from, to], blend }) {
    if (audio.duration < to) return;
    const a = floor(from * audio.sampleRate), b = floor(to * audio.sampleRate);
    const length = floor((blend || 0.08) * audio.sampleRate);
    for (let c = 0; c < audio.numberOfChannels; c++) {
        const data = audio.getChannelData(c);
        for (let i = 0; i < length; i++) {
            const t = i / length;
            const [out, into] = blend ? [Math.cos(t * HALF_PI), Math.sin(t * HALF_PI)] : [1 - t, t];
            data[b - length + i] = data[b - length + i] * out + data[a - length + i] * into;
        }
    }
}

// Let go of the tracks heard longest ago. Fetching one again costs little: it is in the pack.
function trimMusic() {
    const inUse = name => name in musicVoices || name === musicWant;
    const held = Object.keys(musicFiles).filter(name => musicFiles[name].audio)
        .sort((a, b) => inUse(b) - inUse(a) || musicFiles[b].used - musicFiles[a].used);
    let secs = 0;
    for (let name of held) {
        secs += musicFiles[name].audio.duration;
        if (secs > MUSIC_KEEP_SECS && !inUse(name)) musicFiles[name].audio = null;
    }
}

// How loud a track should be on this screen. Settings plays it in full, for judging the volume by.
function musicGain(name) {
    return MUSIC[name].gain * (gamePaused && gameState !== 'settings' && FIELD_MUSIC.includes(name) ? MUSIC_PAUSED : 1);
}

// The level a voice has reached. Worked out, as browsers differ in what they report during a ramp.
function musicLevelAt({ ramp }, now) {
    return ramp.low + (ramp.to - ramp.low) * rampShape(ramp, constrain((now - ramp.began) / ramp.secs, 0, 1));
}

// A rise and a fall together keep the loudness even: the squares of the two sum to one
function rampShape({ low, to }, t) {
    return to > low ? sin(t * HALF_PI) : 1 - cos(t * HALF_PI);
}

// Take a voice from wherever it is to a new level. Nothing is ever heard to jump, however soon the
// last change was.
function rampMusic(voice, to, secs, now) {
    const { gain } = voice;
    const ramp = voice.ramp = { low: musicLevelAt(voice, now), to, began: now, secs };
    gain.cancelScheduledValues(0);
    gain.setValueAtTime(ramp.low, now);
    for (let i = 1; i <= 12; i++) gain.linearRampToValueAtTime(ramp.low + (to - ramp.low) * rampShape(ramp, i / 12), now + secs * i / 12);
}

function startMusic(name, ctx) {
    const now = ctx.currentTime;
    const secs = FIELD_MUSIC.includes(name) && FIELD_MUSIC.includes(musicNow) ? MUSIC_DRIFT : MUSIC_HANDOFF;
    // The outgoing track fades. Any that were still fading before it go at once, so no more than
    // two are ever heard however fast things change.
    for (let other in musicVoices) {
        if (other === musicNow) fadeMusic(other, ctx, secs);
        else if (other !== name) dropMusic(other, ctx);
    }
    let voice = musicVoices[name];
    if (!voice) {
        const { audio } = musicFiles[name];
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        gain.gain.value = 0;
        source.buffer = audio;
        source.loop = true;
        if (audio.duration >= MUSIC[name].loop[1]) [source.loopStart, source.loopEnd] = MUSIC[name].loop;
        source.connect(gain);
        gain.connect(musicBus);
        source.onended = () => gain.disconnect();
        const from = musicSpot[name] || 0;
        source.start(0, from);
        voice = musicVoices[name] = { source, gain: gain.gain, from, at: now, ramp: { low: 0, to: 0, began: now, secs } };
    }
    voice.endAt = 0;
    rampMusic(voice, musicGain(name), secs, now);
    musicNow = name;
}

function fadeMusic(name, ctx, secs) {
    const voice = musicVoices[name], now = ctx.currentTime;
    const endAt = now + secs;
    if (voice.endAt && voice.endAt <= endAt) return; // Already on its way
    rampMusic(voice, 0, secs, now);
    voice.endAt = endAt;
}

function endMusic(name, ctx, at = ctx.currentTime) {
    const { source, from, at: began } = musicVoices[name];
    const [start, end] = source.loopEnd ? [source.loopStart, source.loopEnd] : [0, source.buffer.duration];
    const spot = from + ctx.currentTime - began;
    musicSpot[name] = spot < end ? spot : start + (spot - start) % (end - start);
    source.stop(at);
    delete musicVoices[name];
    if (musicFiles[name]) musicFiles[name].used = performance.now();
}

function dropMusic(name, ctx) {
    fadeMusic(name, ctx, 0.15); // Just enough not to click
    endMusic(name, ctx, ctx.currentTime + 0.2);
}

// Everything quiet at once, each track keeping its place
function stopMusic(ctx) {
    for (let name in musicVoices) dropMusic(name, ctx);
    musicNow = null;
}

// Called every frame
function updateMusic() {
    const want = musicForScreen();
    if (want !== musicWant) {
        musicWant = want;
        musicWantAt = performance.now();
    }
    if (!audioLoaded || document.hidden) return;
    if (!audioSettings.musicEnabled || want === null) {
        if (musicNow) stopMusic(getAudioContext());
        fieldTrack = null; // Whatever suits when it is turned on again
        if (audioSettings.musicEnabled) loadMusic('title'); // Ready for when the intro ends
        return;
    }
    const ctx = liveAudio();
    if (!ctx) {
        readyMusic(want);
        return;
    }

    if (!musicBus) {
        musicBus = ctx.createGain();
        musicBus.gain.value = 0;
        musicBus.connect(audioOut(ctx));
    }
    const ducked = ctx.currentTime < musicDuckUntil;
    const level = audioSettings.musicVolume * (ducked ? 0.4 : 1);
    if (level !== musicLevel) {
        musicBus.gain.setTargetAtTime(level, ctx.currentTime, ducked ? 0.08 : 0.25);
        musicLevel = level;
    }

    for (let name in musicVoices) {
        const { endAt } = musicVoices[name];
        if (endAt && ctx.currentTime >= endAt) endMusic(name, ctx);
    }
    if (musicNow) {
        const voice = musicVoices[musicNow], level = musicGain(musicNow);
        if (voice.ramp.to !== level) rampMusic(voice, level, MUSIC_DIM, ctx.currentTime);
    }
    if (fieldTrack && !gamePaused && want === fieldTrack.name) {
        const dt = min(deltaTime, 100);
        fieldTrack.heard += dt;
        fieldTrack.turned = fieldMusic() === fieldTrack.name ? 0 : fieldTrack.turned + dt;
    }

    if (scoreAhead()) readyMusic(scoreAhead());
    const ready = readyMusic(want); // Asked for at once. The track before it plays on until it is there.
    if (ready) musicFiles[want].used = performance.now();
    if (musicNow && performance.now() - musicWantAt < MUSIC_SETTLE_MS) return;
    if (ready && want !== musicNow) startMusic(want, ctx);
    else if (musicNow && musicMissing()) { // It is not coming, so the one before it makes way for the ambience
        fadeMusic(musicNow, ctx, MUSIC_HANDOFF);
        musicNow = null;
    }
    trimMusic();
}

// Music steps back for a moment, for something that must be heard
function duckMusic(until) {
    musicDuckUntil = max(musicDuckUntil, until);
}

// Out of sight, out of hearing. Each track keeps its place, and the next frame brings it back.
document.addEventListener('visibilitychange', () => {
    if (!audioLoaded) return;
    if (document.hidden) stopMusic(getAudioContext());
    else if (introDone) resumeAudio(); // The system may have suspended sound meanwhile
});

// === WEATHER SYSTEM ===
// Runs once per clock step. gameTime moves by a fraction of a tick, so the day's roll is
// tied to the step that crosses midnight: any later frame, resume or reload has already had it.
function updateWeather() {
    if (growLocation !== 'outdoor') return;

    if (floor(gameTime / DAY_TICKS) > floor((gameTime - timeSpeed) / DAY_TICKS)) {
        const rand = random();
        const frosty = weather.current === 'frost';
        weather.frostWarning = false;
        if (rand < 0.6) {
            weather.current = 'clear';
            weather.cloudCover = random(0, 0.3);
            weather.rainIntensity = 0;
            weather.humidity = random(35, 75);
        } else if (rand < 0.85) {
            weather.current = 'cloudy';
            weather.cloudCover = random(0.5, 0.9);
            weather.rainIntensity = 0;
            weather.humidity = random(55, 90);
        } else {
            weather.current = 'rainy';
            weather.cloudCover = random(0.8, 1);
            weather.rainIntensity = random(0.3, 0.8);
            weather.humidity = random(75, 95);
        }

        // Rare frost: each flowering or ripe plant is a 5% chance, however many are out
        const late = plants.filter(plant => plant.stage === 'flowering' || plant.stage === 'harvest');
        if (late.filter(() => random() < 0.05).length) {
            weather.current = 'frost';
            weather.frostWarning = true;
            weather.rainIntensity = 0;
            if (!frosty) playCue('ice');
            addNotification(player.inventory.frostCover ? '[warning] FROST WARNING! Your frost cover is on.' : '[warning] FROST WARNING! Protect your plants!', 'warning');
        }
    }

    weather.temperature = 60 + sin(dayNightCycle) * 20;
}

// === SAVE/LOAD SYSTEM ===
// There is one save slot. A run is one playthrough, from choosing a starter onwards, and has an id
// that stays with it through saves, reloads, exports and imports. A run may write to the slot
// without asking only while the slot is empty or holds exactly what this page last read or wrote
// there. Anything else in it is another run, a newer save from another tab, or something
// unreadable, and only the player can choose to replace those.
const SAVE_KEY = 'cannaCultivatorSave';
const BACKUP_KEY = 'cannaCultivatorSaveBackup'; // The good save before the latest write
// 1: saves without a version, run id or revision. 2: harvest batches without ids. 3: never more than four plants.
// 4: no reservoir or drip feed, and batches without a location. 5: no farm mishaps. 6: no ladybugs. 7: no story.
// 8: no meteor, and animals were all goats. 11: no Plugs. 12: no Mrs. Gray, and no scenes for the meteor
const SAVE_VERSION = 13;
const IMPORT_LIMIT = 2e6; // Characters. A real save is a few thousand.

let runId = null; // null when no game is being played
let runRevision = 0; // Goes up with every save of the run
let slotText = null; // What this run last read from or wrote to the slot
let progressSaved = false; // Nothing has happened since the last save
let saveWarning = null; // Trouble the player has been told about: 'failed' or 'lost'

function newRunId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); // Only on secure pages
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

// A save from before run ids gets one from its own text, so that every tab gives it the same one
function legacyRunId(raw) {
    let hash = 5381;
    for (let i = 0; i < raw.length; i++) hash = (hash * 33 + raw.charCodeAt(i)) >>> 0;
    return `legacy-${hash.toString(36)}-${raw.length}`;
}

function gameSummary(money, time, plantCount) {
    return `Day ${floor(time / DAY_TICKS)} • $${money.toLocaleString('en-US')} • ${plantCount} plant${plantCount === 1 ? '' : 's'}`;
}

function liveSummary() {
    return gameSummary(player.money, gameTime, plants.length);
}

// --- Reading ---
// Turn save text into { status, save }. status is 'ok', 'damaged' or 'newer' (made by a later
// version of the game). The save is a fresh, complete copy with every value in range, or null.
function parseSave(raw) {
    try {
        const data = JSON.parse(raw);
        if (data && Number.isFinite(data.version) && data.version > SAVE_VERSION) return { status: 'newer', save: null };
        return { status: 'ok', save: normalizeSave(data, raw) };
    } catch (e) {
        return { status: 'damaged', save: null };
    }
}

// Throws if the save lacks something that cannot be made up without losing what the player had.
// Smaller gaps, common in older saves, are filled in.
function normalizeSave(data, raw) {
    const need = (ok, what) => {
        if (!ok) throw new Error(`Bad save: ${what}`);
    };
    // The top limit is past anything play can reach, and keeps sums from growing into Infinity
    const num = (value, fallback, low = 0, high = 1e12) => Number.isFinite(value) ? min(high, max(low, value)) : fallback;
    const known = name => typeof name === 'string' && Object.hasOwn(strainDatabase, name);
    const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
    const gender = value => value === 'male' || value === 'female' ? value : null;
    const mark = item => item.frostPlus === true ? { frostPlus: true } : {};

    need(object(data) && object(data.player) && object(data.player.inventory), 'player');
    const from = data.player;
    const stock = from.inventory;
    need(Number.isFinite(from.money), 'money');
    need(Number.isFinite(data.gameTime), 'time');
    need(object(stock.nutrients) && object(stock.lights) && object(data.weather), 'stock or weather');
    need(Array.isArray(stock.seeds) && stock.seeds.every(seed => object(seed) && known(seed.strain)), 'seeds');
    need(Array.isArray(from.harvestedWeed) && from.harvestedWeed.every(weed => object(weed) && known(weed.strain)), 'harvest');
    need(Array.isArray(from.unlockedStrains), 'strains');
    need(Array.isArray(data.plants) && data.plants.length <= trayCount(stock) &&
        data.plants.every(plant => object(plant) && known(plant.strain) && object(plant.nutrients)), 'plants');

    const start = newPlayer();
    const owner = {
        money: num(from.money, 0),
        inventory: {
            seeds: stock.seeds.map(seed => ({ strain: seed.strain, gender: gender(seed.gender), quality: num(seed.quality, 1, 0, 1), ...mark(seed) })),
            nutrients: Object.fromEntries(Object.keys(start.inventory.nutrients).map(name => [name, num(stock.nutrients[name], 0)])),
            pesticide: num(stock.pesticide, 0),
            water: num(stock.water, 0),
            lights: { type: stock.lights.power >= 150 ? 'advanced' : 'basic', power: num(stock.lights.power, 100, 100, 150) },
            frostCover: stock.frostCover === true,
            extraTray: stock.extraTray === true,
            reservoir: stock.reservoir === true || stock.dripFeed === true, // The one cannot be bought without the other
            tank: stock.reservoir === true ? num(stock.tank, 0, 0, RESERVOIR.holds) : 0,
            dripFeed: stock.dripFeed === true
        },
        harvestedWeed: from.harvestedWeed.map(weed => ({
            id: weed.id, strain: weed.strain, amount: num(weed.amount, 0), quality: num(weed.quality, 0, 0, 100), price: num(weed.price, 0), ...mark(weed),
            ...(['indoor', 'outdoor'].includes(weed.location) ? { location: weed.location } : {}), // Older batches do not say, and that stays so
            ...savedHolds(weed.held) // Nothing is reserved in older saves
        })).filter(weed => weed.amount > 0), // Older versions could keep an empty harvest
        completedFirstHarvest: from.completedFirstHarvest === true,
        unlockedStrains: [...new Set([...start.unlockedStrains, ...from.unlockedStrains.filter(known)])]
    };
    numberBatches(owner, from.nextBatch);
    owner.plugs = savedPlugs(from.plugs, from.story, floor(num(data.gameTime, 0) / DAY_TICKS)); // Blank in older saves
    owner.market = savedMarket(from.market); // Missing in older saves: made when the game loads
    trimHolds(owner, floor(num(data.gameTime, 0) / DAY_TICKS));
    owner.journal = savedJournal(from.journal);
    owner.mishaps = savedMishaps(from.mishaps, floor(num(data.gameTime, 0) / DAY_TICKS), goodEvent);
    owner.ladybug = savedLadybug(from.ladybug, floor(num(data.gameTime, 0) / DAY_TICKS));
    owner.meteor = savedMeteor(from.meteor, floor(num(data.gameTime, 0) / DAY_TICKS), floor(num(data.dayNightCycle, 0) / TWO_PI), owner);
    // FROST+ stock proves a FROST+ harvest, as its mark is only passed on by one
    const held = [...owner.inventory.seeds, ...owner.harvestedWeed, ...data.plants];
    const frosty = [...(Array.isArray(from.frostPlusStrains) ? from.frostPlusStrains.filter(known) : []),
        ...held.filter(item => item.frostPlus === true).map(item => item.strain)];
    if (frosty.length) owner.frostPlusStrains = [...new Set(frosty)];

    const growLocation = [data.growLocation, data.plants.length && data.plants[0].location].find(place => place === 'indoor' || place === 'outdoor') || 'indoor';
    const grown = data.plants.map(plant => {
        const age = num(plant.age, 0);
        const size = num(plant.height, 20, 1, 1000);
        return {
            strain: plant.strain,
            location: plant.location === 'indoor' || plant.location === 'outdoor' ? plant.location : growLocation,
            x: num(plant.x, 0),
            y: num(plant.y, 0),
            age,
            stage: ['seedling', 'vegetative', 'flowering', 'harvest'].includes(plant.stage) ? plant.stage : stageAt(plant.strain, age),
            health: num(plant.health, 100, 0, 100),
            height: size,
            width: num(plant.width, size * 0.4, 1, 1000),
            gender: gender(plant.gender) || 'female',
            nutrients: Object.fromEntries(Object.keys(start.inventory.nutrients).map(name => [name, num(plant.nutrients[name], 50, 0, 100)])),
            water: num(plant.water, 80, 0, 100),
            light: num(plant.light, 100, 0, 150),
            pests: num(plant.pests, 0, 0, 100),
            yield: num(plant.yield, 0),
            potency: num(plant.potency, strainDatabase[plant.strain].potency, 0, 100),
            // Left missing if the save has none, for regrowBuds()
            buds: Array.isArray(plant.buds) ? plant.buds.filter(object).slice(0, 16) : undefined,
            lastWatered: num(plant.lastWatered, 0),
            lastFed: num(plant.lastFed, 0),
            frostPlus: plant.frostPlus === true,
            frostExposure: num(plant.frostExposure, 0, 0, 100),
            frostDamage: num(plant.frostDamage, 0, 0, 100),
            guardUntil: num(plant.guardUntil, 0)
        };
    });
    // One ladybug at most, outdoors, and never for longer than a visit lasts
    const now = num(data.gameTime, 0);
    const guarded = grown.find(plant => plant.location === 'outdoor' && plant.guardUntil > now);
    for (let plant of grown) plant.guardUntil = plant === guarded ? min(plant.guardUntil, now + LADYBUG.days * DAY_TICKS) : 0;

    const isNew = !object(from.achievements);
    if (!isNew) owner.achievements = from.achievements;
    owner.achievements = achievementRecord(owner, grown.length);
    owner.story = savedStory(from.story, owner.achievements.stats, floor(now / DAY_TICKS), owner.meteor);
    const sky = data.weather;
    const calm = newWeather();
    const version = Number.isFinite(data.version) ? data.version : 1;
    return {
        version,
        runId: typeof data.runId === 'string' && data.runId.length > 0 && data.runId.length <= 80 ? data.runId : legacyRunId(raw),
        revision: floor(num(data.revision, 0, 0, Number.MAX_SAFE_INTEGER - 1)),
        savedAt: Number.isFinite(data.savedAt) ? data.savedAt : null,
        player: owner,
        plants: grown,
        gameTime: num(data.gameTime, 0),
        dayNightCycle: num(data.dayNightCycle, 0),
        growLocation,
        selectedStrain: known(data.selectedStrain) ? data.selectedStrain : STARTER_STRAINS[0],
        weather: {
            current: ['clear', 'cloudy', 'rainy', 'frost'].includes(sky.current) ? sky.current : calm.current,
            temperature: num(sky.temperature, calm.temperature, -100, 200),
            humidity: num(sky.humidity, calm.humidity, 0, 100),
            cloudCover: num(sky.cloudCover, 0, 0, 1),
            rainIntensity: num(sky.rainIntensity, 0, 0, 1),
            frostWarning: sky.frostWarning === true
        },
        audioSettings: data.audioSettings
    };
}

// Give an id to every batch that lacks one of its own, as those in older saves do
function numberBatches(owner, next) {
    const isId = id => Number.isSafeInteger(id) && id > 0 && id < 1e12;
    const stock = owner.harvestedWeed;
    owner.nextBatch = stock.reduce((top, { id }) => isId(id) ? max(top, id + 1) : top, isId(next) ? next : 1);
    const seen = new Set();
    for (let batch of stock) {
        if (!isId(batch.id) || seen.has(batch.id)) batch.id = owner.nextBatch++;
        seen.add(batch.id);
    }
}

// The text under a key: null when there is none, undefined when the browser blocks storage
function readStored(key) {
    try {
        return localStorage.getItem(key);
    } catch (e) {
        return undefined;
    }
}

// What the slot holds now: { raw, status, summary, savedAt, runId }, where status is 'empty',
// 'blocked' or as parseSave has it. Asked every frame by the title, so parsed only on change.
let slotSeen = null;
function saveSlot() {
    const raw = readStored(SAVE_KEY);
    if (slotSeen && slotSeen.raw === raw) return slotSeen;
    if (raw === null || raw === undefined) return slotSeen = { raw, status: raw === null ? 'empty' : 'blocked', summary: '' };
    const { status, save } = parseSave(raw);
    return slotSeen = save ? {
        raw, status, savedAt: save.savedAt, runId: save.runId, revision: save.revision,
        summary: gameSummary(save.player.money, save.gameTime, save.plants.length)
    } : { raw, status, summary: status === 'newer' ? 'From a newer version' : 'Cannot be read' };
}

function hasSavedGame() {
    return saveSlot().status === 'ok';
}

// A fresh copy of the saved game, or null when there is none that can be used
function readSave() {
    const raw = readStored(SAVE_KEY);
    return raw ? parseSave(raw).save : null;
}

// --- Writing ---
function ownsSlot() {
    const { raw } = saveSlot();
    return raw === null || (slotText !== null && raw === slotText);
}

function buildSave() {
    return {
        version: SAVE_VERSION,
        runId,
        revision: runRevision + 1,
        savedAt: Date.now(),
        player: player,
        plants: plants.map(p => ({
            strain: p.strain,
            location: p.location,
            x: p.x,
            y: p.y,
            age: p.age,
            stage: p.stage,
            health: p.health,
            height: p.height,
            width: p.width,
            gender: p.gender,
            nutrients: p.nutrients,
            water: p.water,
            light: p.light,
            pests: p.pests,
            yield: p.yield,
            potency: p.potency,
            buds: p.buds, // Counted for the yield
            lastWatered: p.lastWatered,
            lastFed: p.lastFed,
            // Left out of the save unless set
            frostPlus: p.frostPlus || undefined,
            frostExposure: p.frostExposure || undefined,
            frostDamage: p.frostDamage || undefined,
            guardUntil: isGuarded(p) ? p.guardUntil : undefined
        })),
        gameTime: gameTime,
        dayNightCycle: dayNightCycle,
        growLocation: growLocation,
        selectedStrain: selectedStrain,
        weather: weather,
        audioSettings: audioSettings
    };
}

// Put text in the slot, keeping the good save it replaces as the backup. A write either happens
// whole or leaves the slot as it was; returns whether it happened.
function writeSlot(text) {
    const before = saveSlot();
    const put = () => {
        localStorage.setItem(SAVE_KEY, text);
        if (localStorage.getItem(SAVE_KEY) !== text) throw new Error('The save did not stay');
    };
    try {
        if (before.status === 'ok') localStorage.setItem(BACKUP_KEY, before.raw);
    } catch (e) { /* No room for a backup: the save itself matters more */ }
    try {
        put();
        return true;
    } catch (e) {
        try {
            // Room may be short because of the backup. The slot is still good, so let that go.
            if (before.status === 'ok') {
                localStorage.removeItem(BACKUP_KEY);
                put();
                return true;
            }
        } catch (e) { /* Reported below */ }
        console.error('Save failed:', e);
        return false;
    }
}

// Write this run to the slot, whatever is there. Callers have checked ownsSlot() or asked.
function storeRun() {
    const text = JSON.stringify(buildSave());
    if (!writeSlot(text)) return false;
    runRevision++;
    slotText = text;
    progressSaved = true;
    saveWarning = null;
    return true;
}

function saveGame() {
    if (storeRun()) {
        requestPersistence();
        playButtonSFX('confirm');
        addNotification('[save] Game saved successfully!', 'success');
        return true;
    }
    addNotification(saveTrouble(), 'error');
    return false;
}

function saveTrouble() {
    return saveSlot().status === 'blocked' ? '[warning] This browser blocks saving. Export from Settings.'
        : '[warning] Not saved: storage is full or failing. Export from Settings.';
}

// Quiet autosave, for moments worth keeping. Never per frame, and never over anything but this
// run's own latest save. Trouble is mentioned once, not at every checkpoint.
function checkpoint() {
    if (runId === null || noticeLostSlot()) return;
    const blocked = saveSlot().status === 'blocked';
    if (!blocked && (!ownsSlot() || storeRun())) return;
    if (saveWarning === 'failed') return;
    saveWarning = 'failed';
    addNotification(saveTrouble(), 'error');
}

// True if another tab has written to the slot since this run last did
function noticeLostSlot() {
    // Also keeps the save from being read while the page loads, before p5 has added min() and max()
    if (runId === null || slotText === null) return false;
    const { raw, status } = saveSlot();
    if (status === 'blocked' || raw === null || raw === slotText) return false;
    if (saveWarning !== 'lost') {
        saveWarning = 'lost';
        addNotification('[warning] Another tab changed the save. Autosave is off here.', 'warning');
    }
    return true;
}

window.addEventListener('storage', e => {
    if (e.key === SAVE_KEY) noticeLostSlot();
});

// Best effort: phones may close a background page without another word
function flushRun() {
    if (!progressSaved) checkpoint();
}
document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushRun();
});
window.addEventListener('pagehide', flushRun);

// Saving over this run's own save is routine. Anything else in the slot asks first.
function requestSave() {
    const slot = saveSlot();
    if (slot.status === 'blocked' || ownsSlot()) {
        playButtonSFX();
        saveGame();
        return;
    }
    const newer = slot.runId === runId;
    openModal({
        title: newer ? 'Replace newer save?' : slot.status === 'ok' ? 'Replace saved game?' : 'Replace unreadable save?',
        text: newer ? 'Another tab saved this game after this one did. Replacing that save cannot be undone.'
            : slot.status === 'ok' ? 'There is one save slot, and it holds a different game. Replacing it cannot be undone.'
            : 'The save slot holds something this game cannot read. You can export it from Settings first.',
        rows: [['Saved game', slot.summary], ['This game', liveSummary()]],
        confirm: '[save] Replace save', danger: true, run: () => ifSlotIs(slot.raw, saveGame, requestSave)
    });
}

// A confirmation holds only for the save it described
function ifSlotIs(raw, run, otherwise) {
    if (saveSlot().raw === raw) run();
    else otherwise();
}

function requestQuit() {
    const leave = () => {
        // Nothing of this run stays behind to mix with the saved game or the next one
        player = newPlayer();
        plants = [];
        selectedPlant = null;
        runId = slotText = null;
        gameState = 'titleScreen';
        gamePaused = false;
    };
    flushRun();
    if (progressSaved) {
        playButtonSFX();
        leave();
        return;
    }
    openModal({
        title: 'Leave this game?',
        text: slotText !== null ? 'Anything since your last save will be lost.' : 'This game has not been saved, so all of it will be lost.',
        rows: [['This game', liveSummary()]],
        confirm: '[menu] Leave game', danger: true, run: leave
    });
}

// --- Loading ---
function loadGame() {
    const raw = readStored(SAVE_KEY);
    const { status, save } = raw ? parseSave(raw) : { status: 'empty', save: null };
    if (!save) {
        addNotification(raw === undefined ? '[warning] This browser blocks saved games.' : status === 'empty' ? '[warning] No saved game found!'
            : '[warning] The saved game cannot be read. See Save data in Settings.', 'error');
        return false;
    }
    return applySave(save, raw, '[save] Game loaded successfully!');
}

// Make a save from parseSave() the live game. raw: the slot text it came from, or null if it is
// not in the slot. Everything that could fail happens before the live game is touched.
function applySave(save, raw, message) {
    let grown;
    try {
        grown = save.plants.map(data => {
            const { buds, ...rest } = data;
            const plant = Object.assign(new Plant(data.strain, data.location, data.x, data.y), rest);
            if (buds) plant.buds = buds;
            else plant.regrowBuds();
            return plant;
        });
    } catch (e) {
        console.error('Load failed:', e);
        addNotification('[warning] Failed to load game!', 'error');
        return false;
    }

    // Credit anything the save already proves
    const credited = earnAchievements(save.player.achievements, save.player, null);
    player = save.player;
    plants = grown;
    selectedPlant = null;
    storyTalk = null;
    storyLine = storyPart = 0;
    clearLab();
    gameTime = save.gameTime;
    dayNightCycle = save.dayNightCycle;
    growLocation = save.growLocation;
    selectedStrain = save.selectedStrain;
    weather = save.weather;
    resetSkyCues();
    restoreAudioSettings(save);

    runId = save.runId;
    runRevision = save.revision;
    slotText = raw;
    saveWarning = null;
    progressSaved = raw !== null;
    gamePaused = false;
    gameState = 'growing';
    addNotification(message, 'success');
    const newOrders = refreshMarket();
    const helped = helpIfStuck();
    if (credited.length) announceAchievements(credited, ' credited from your save');
    if (raw !== null && (credited.length || newOrders || helped || save.version < SAVE_VERSION)) checkpoint(); // Keep the upgrade
    return true;
}

// --- Export, import and recovery ---
let saveDataFrom = 'settings'; // Where Back goes

function openSaveData(from) {
    playButtonSFX();
    saveDataFrom = from;
    gameState = 'saveData';
}

// The game being played, or else whatever the slot holds, readable or not
function exportSave() {
    playButtonSFX();
    const text = runId !== null ? JSON.stringify(buildSave()) : saveSlot().raw;
    if (!text) {
        addNotification('There is no saved game to export', 'error');
        return;
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    link.download = `canna-cultivator-save-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    addNotification('[export] Save file exported', 'success');
}

let importInput = null; // Held so the browser cannot drop it while the file picker is open
function chooseImport() {
    playButtonSFX();
    const input = importInput = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.addEventListener('change', async () => {
        const file = input.files[0];
        if (!file) return;
        let text = null;
        try {
            if (file.size <= IMPORT_LIMIT) text = await file.text();
        } catch (e) { /* Reported by offerImport */ }
        if (gameState === 'saveData' && !modal) offerImport(text);
    });
    input.click();
}

function offerImport(text) {
    const { status, save } = text === null ? { status: 'damaged' } : parseSave(text);
    if (!save) {
        addNotification(status === 'newer' ? '[warning] That save needs a newer version. Update the game first.' : '[warning] That file is not a usable save. Nothing changed.', 'error');
        return;
    }
    const slot = saveSlot();
    const rows = [['Imported game', gameSummary(save.player.money, save.gameTime, save.plants.length)]];
    if (slot.summary) rows.push(['Saved game', slot.summary]);
    const replaces = slot.raw !== null && slot.status !== 'blocked';
    const unsaved = runId !== null && !progressSaved;
    openModal({
        title: 'Import this save?',
        text: `${replaces ? 'It replaces the game in the save slot.' : 'It becomes your saved game.'}${unsaved ? ' The game you are playing is not saved and will be lost.' : ''}`,
        rows, confirm: replaces ? '[save] Replace save' : '[install] Import', danger: replaces || unsaved,
        run: () => ifSlotIs(slot.raw, () => {
            // If it cannot be stored it can still be played, as a run that does not own the slot
            const stored = writeSlot(text);
            if (applySave(save, stored ? text : null, '[save] Save imported') && !stored) addNotification(saveTrouble(), 'error');
        }, () => offerImport(text))
    });
    pressed.held = false;
    guardRepeats({ all: true }); // It opens by itself, so a press may already be on its way
}

function offerRestore() {
    const raw = readStored(BACKUP_KEY);
    const { save } = raw ? parseSave(raw) : { save: null };
    if (!save) return;
    const slot = saveSlot();
    openModal({
        title: 'Restore the backup?',
        text: 'This puts back the last good save. Export the unreadable one first if you want to keep it.',
        rows: [['Backup', gameSummary(save.player.money, save.gameTime, save.plants.length)], ['Saved game', slot.summary]],
        confirm: '[restore] Restore', run: () => ifSlotIs(slot.raw, () => {
            if (writeSlot(raw)) addNotification('[done] Backup restored. Continue from the title.', 'success');
            else addNotification(saveTrouble(), 'error');
        }, offerRestore), focusAfter: 'escape'
    });
}

function drawSaveDataScreen() {
    push();
    drawMenuBackdrop();
    buttons = [];

    const m = metrics();
    const slot = saveSlot();
    const playing = runId !== null;
    const backup = !['ok', 'empty', 'blocked'].includes(slot.status) && !playing && readStored(BACKUP_KEY);
    const inner = drawPanel(560 * m.k, 330 * m.k);
    const area = drawHeader('Save data', null, inner);
    const btnRows = 2;
    const btnY = area.y + area.h - m.btn * btnRows - m.gap * (btnRows - 1);

    const rows = [['Saved game', { empty: 'None yet', blocked: 'Blocked by this browser' }[slot.status] || slot.summary],
        ['Last saved', slot.savedAt ? new Date(slot.savedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : slot.status === 'ok' ? 'Not recorded' : '—']];
    rows.push(['Offline play', offlineLabel()]);
    if (playing) rows.push(['This game', `${liveSummary()} • ${progressSaved ? 'Saved' : 'Not saved'}`]);
    textFont(UI_FONT);
    noStroke();
    const rowH = min(28 * m.k, (btnY - m.gap - area.y) * 0.62 / rows.length);
    rows.forEach(([name, value], i) => drawStat(name, value, area.x, area.y + rowH * (i + 0.5), area.w, min(15 * m.k, rowH * 0.75)));
    const noteY = area.y + rowH * rows.length;
    fill(...UI.soft);
    textStyle(NORMAL);
    fitParagraph(slot.status === 'newer' ? 'This save was made by a newer version of the game. Update the game to open it.'
        : slot.status === 'damaged' ? 'This save is damaged. Nothing will overwrite it unless you say so.'
        : `Saves stay in this browser${app.persisted ? '' : ', which may clear them if space runs short'}. Export a file to keep a copy or move to another device.`,
        { x: area.x, y: noteY, w: area.w, h: btnY - m.gap - noteY }, 13 * m.k, 9);

    const entries = [
        ['export', playing ? '[export] Export this game' : '[export] Export save', 'secondary', exportSave, playing || !!slot.raw],
        ['import', '[install] Import a file', 'secondary', chooseImport, true],
        ...(backup && parseBackup(backup) ? [['restore', '[restore] Restore backup', 'primary', offerRestore, true]]
            : app.offline === 'failed' ? [['retry', '[update] Retry download', 'secondary', retryDownload, true]] : []),
        ['escape', '[back] Back', 'quiet', () => {
            playButtonSFX('close');
            gameState = saveDataFrom;
        }, true]
    ];
    const half = (area.w - m.gap) / 2;
    entries.forEach(([id, label, look, action, usable], i) => {
        const last = i === entries.length - 1 && i % 2 === 0; // Alone on its row
        const btn = new Button(area.x + (i % 2) * (half + m.gap), btnY + floor(i / 2) * (m.btn + m.gap), last ? area.w : half, m.btn, label, action, look, id);
        btn.enabled = usable;
        buttons.push(btn);
    });
    pop();
}

let backupSeen = { raw: null, usable: false }; // Parsed only on change
function parseBackup(raw) {
    if (raw !== backupSeen.raw) backupSeen = { raw, usable: parseSave(raw).status === 'ok' };
    return backupSeen.usable;
}

// === INSTALLED APP ===
// sw.js keeps the whole game on the device. This side registers it, says how far it has got, and
// offers a new release without interrupting play.
const RESUME_KEY = 'cannaCultivatorResume'; // A game that could not go in the save slot, kept through an update
const UPDATE_CHECK_MS = 30 * 60 * 1000;
const RETRY_MS = 60 * 1000; // After a download that failed. Doubles each time, up to the above.

const app = {
    offline: 'serviceWorker' in navigator ? 'starting' : 'unsupported', // starting, downloading, ready, failed, unsupported
    progress: '', // Of the first download, or of a repair
    updating: '', // Of a new release, while this one goes on working
    trouble: null, // Why a download stopped: { reason: 'space' or 'connection', left: bytes to go }
    version: '',
    update: '', // 'waiting' for the player's word, or 'reload' once another tab has given it
    applying: false,
    installPrompt: null, // The browser's own install dialog, when it offers one
    persisted: false
};
let registration = null;
let lastUpdateCheck = 0;
let failedDownloads = 0; // In a row, without getting any further
let bestDownload = 0; // Bytes there when one last failed
let toldNoSpace = false;
const watchedWorkers = new WeakSet();
let appNotices = []; // Held until the title is on screen, where they can be read

function tellPlayer(message, type) {
    if (introDone) addNotification(message, type);
    else appNotices.push([message, type]);
}

function showAppNotices() {
    for (let [message, type] of appNotices) addNotification(message, type);
    appNotices = [];
}

// Called once the title is up, so the pack never competes with what the first screens need
async function startApp() {
    refreshPersistence();
    if (app.offline === 'unsupported') return;
    const workers = navigator.serviceWorker;
    let controlled = !!workers.controller;
    workers.addEventListener('controllerchange', () => {
        if (app.applying) location.reload();
        else if (controlled) offerUpdateSoon('reload');
        controlled = true;
    });
    workers.addEventListener('message', ({ data }) => {
        if (data.type === 'progress') {
            const far = `${floor(data.bytes / 1e6)} of ${round(data.size / 1e6)} MB`;
            if (app.offline === 'ready' && data.version !== app.version) app.updating = far;
            else app.progress = far;
        }
        if (data.type === 'failed') downloadStopped(data);
    });
    await registerWorker();
    setInterval(checkForUpdate, RETRY_MS);
}

// The worker says why before it gives up. What had arrived is kept.
function downloadStopped({ reason, left, bytes }) {
    app.trouble = { reason, left };
    app.updating = '';
    if (bytes > bestDownload) failedDownloads = 0; // It got further, so a slow connection need not wait longer each time
    bestDownload = bytes;
    if (reason !== 'space' || toldNoSpace) return;
    toldNoSpace = true;
    const need = `about ${ceil(left / 1e6)} MB`;
    tellPlayer(app.offline === 'ready' ? `[warning] The new version needs ${need} of free space. This one still works offline.`
        : `[warning] Offline play needs ${need} more free space. Everything else works.`, 'warning');
}

// The player's own way to try again, without waiting for the next try
function retryDownload() {
    playButtonSFX();
    if (!navigator.onLine) {
        addNotification('[warning] No connection. The download goes on by itself once there is one.', 'warning');
        return;
    }
    failedDownloads = 0;
    toldNoSpace = false;
    lastUpdateCheck = 1;
    checkForUpdate();
    app.offline = 'starting';
}

// Also starts a first download over: the browser forgets a worker that never finished installing.
// A worker from an earlier visit is asked at once, as register() can hang for a long time offline.
async function registerWorker() {
    lastUpdateCheck = Date.now();
    const workers = navigator.serviceWorker;
    try {
        const known = await workers.getRegistration();
        // Not one for a wider scope, which would belong to another site on this host
        if (known && known.active && known.scope === new URL('./', location.href).href) useRegistration(known);
    } catch (e) { /* register() reports the trouble */ }
    try {
        const made = await workers.register('sw.js', { scope: './', updateViaCache: 'none' });
        if (!made) throw new Error('Blocked by the browser');
        useRegistration(made);
    } catch (e) {
        if (registration && registration.active) { // What is installed goes on working
            console.log('Update check skipped:', e);
            return;
        }
        console.log('Offline play unavailable:', e);
        app.offline = 'failed';
        app.trouble = null;
        failedDownloads++;
    }
}

function useRegistration(found) {
    if (registration === found) return;
    registration = found;
    if (found.waiting && found.active) offerUpdateSoon('waiting');
    if (found.installing) watchDownload(found.installing);
    found.addEventListener('updatefound', () => watchDownload(found.installing));
    if (found.active) checkPack(found.active, false);
}

function watchDownload(worker) {
    if (!worker || watchedWorkers.has(worker)) return;
    watchedWorkers.add(worker);
    const first = !registration.active;
    let arrived = false;
    if (first) app.offline = 'downloading';
    worker.addEventListener('statechange', () => {
        if (worker.state === 'installed') {
            arrived = true;
            failedDownloads = bestDownload = 0;
            app.updating = '';
            app.trouble = null;
            if (!first) offerUpdateSoon('waiting');
        }
        if (worker.state === 'activated') checkPack(worker, first);
        if (worker.state === 'redundant' && !arrived) { // What did arrive is kept, and the next try goes on from it
            failedDownloads++;
            if (first) app.offline = 'failed';
        }
    });
}

// Ready means the worker has counted every file of its pack. isNews: say so when it is.
function checkPack(worker, isNews) {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = ({ data }) => {
        app.version = data.version;
        app.offline = data.failed ? 'failed' : data.missing ? 'downloading' : 'ready';
        app.trouble = data.failed ? { reason: data.reason, left: data.left } : null;
        if (app.offline === 'ready' && isNews) tellPlayer('[done] Offline ready. The whole game is on this device.', 'success');
        isNews = true; // Anything after the first answer is a repair finishing
    };
    worker.postMessage('status', [port2]);
}

function offlineLabel() {
    const { reason, left } = app.trouble || {};
    const need = `${ceil(left / 1e6)} MB`;
    return {
        starting: 'Checking…',
        downloading: `Downloading ${app.progress}`,
        ready: app.updating ? `Ready • update ${app.updating}` : reason === 'space' ? `Ready • update needs ${need}` : `Ready • version ${app.version.slice(0, 6)}`,
        failed: reason === 'space' ? `No room: needs ${need} more` : reason ? `Stopped with ${need} to go` : 'Not downloaded yet',
        unsupported: 'Not available in this browser'
    }[app.offline];
}

// Look for a new release, or pick up a download that failed. Often called, seldom acts.
function checkForUpdate() {
    const wait = failedDownloads ? min(UPDATE_CHECK_MS, RETRY_MS * 2 ** (failedDownloads - 1)) : UPDATE_CHECK_MS;
    if (!lastUpdateCheck || Date.now() - lastUpdateCheck < wait) return;
    if (!registration || !registration.active) {
        if (app.offline === 'failed') registerWorker();
        return;
    }
    lastUpdateCheck = Date.now();
    if (app.offline === 'failed') checkPack(registration.active, true);
    registration.update().catch(() => console.log('Update check skipped: no connection'));
}
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkForUpdate();
});
window.addEventListener('online', () => {
    if (!lastUpdateCheck) return; // Not started yet
    lastUpdateCheck = 1; // Whatever was waiting need not wait longer
    checkForUpdate();
});

// --- Updating ---
function offerUpdateSoon(state) {
    if (!app.update) tellPlayer('[update] Update ready. Get it from the title or pause menu.', 'info');
    app.update = state;
}

function requestUpdate(cannotKeep = false) {
    flushRun();
    const unsaved = runId !== null && !progressSaved;
    const kept = keptRun();
    openModal({
        title: 'Update the game?',
        text: cannotKeep ? 'This browser cannot store the game you are playing. Updating now loses it. Export it from Settings first.'
            : unsaved ? `The game reopens on the new version and offers this game again.${kept && kept.runId !== runId ? ' It takes the place of the one kept from the last update.' : ''}`
            : 'The game reopens on the new version. Your saved game stays as it is.',
        rows: runId === null ? [] : [['This game', `${liveSummary()} • ${!unsaved ? 'Saved' : cannotKeep ? 'Not saved' : 'Will be kept'}`]],
        confirm: cannotKeep ? '[update] Lose it and update' : '[update] Update now', danger: cannotKeep,
        run: () => {
            if (unsaved && !cannotKeep && !keepRun()) requestUpdate(true);
            else applyUpdate();
        }
    });
}

function applyUpdate() {
    app.applying = true;
    if (!registration.waiting) { // Another tab got there first
        location.reload();
        return;
    }
    registration.waiting.postMessage('apply'); // Its taking over reloads the page
    setTimeout(() => {
        app.applying = false;
        addNotification('[warning] The update did not start. Close every tab of the game and reopen it.', 'error');
    }, 10000);
}

// A run that does not own the save slot gets through the reload in a place of its own
function keepRun() {
    const text = JSON.stringify(buildSave());
    try {
        localStorage.setItem(RESUME_KEY, text);
        return localStorage.getItem(RESUME_KEY) === text;
    } catch (e) {
        return false;
    }
}

let keptSeen = { raw: null, save: null }; // Asked every frame by the title, so parsed only on change
function keptRun() {
    const raw = readStored(RESUME_KEY) || null;
    if (raw !== keptSeen.raw) keptSeen = { raw, save: raw && parseSave(raw).save };
    return keptSeen.save;
}

function resumeKeptRun() {
    const { save } = parseSave(readStored(RESUME_KEY));
    const slot = saveSlot();
    // It may still own the slot, if all that went wrong before the update was a failed write
    const owns = slot.runId === save.runId && slot.revision < save.revision;
    if (!applySave(save, owns ? slot.raw : null, '[save] Welcome back. This game is not saved yet.')) return;
    progressSaved = false;
    localStorage.removeItem(RESUME_KEY);
}

// --- Installing ---
window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); // Offered from the title instead
    app.installPrompt = event;
});
window.addEventListener('appinstalled', () => {
    app.installPrompt = null;
    tellPlayer('[done] Installed. Open it from your home screen or apps.', 'success');
});

// How this browser installs the game: 'prompt', the steps to follow by hand, or null
function installWay() {
    if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone) return null;
    if (app.installPrompt) return 'prompt';
    const agent = navigator.userAgent;
    const touchMac = /Macintosh/.test(agent) && navigator.maxTouchPoints > 1; // How an iPad describes itself
    if (/iPhone|iPad|iPod/.test(agent) || touchMac) return 'Tap Share, then Add to Home Screen. If it is not listed, open this page in Safari.';
    if (/Android.*Firefox/.test(agent)) return 'Open the browser menu, then choose Install or Add to Home screen.';
    if (/Macintosh.*Version\/(1[7-9]|[2-9]\d).*Safari/.test(agent)) return 'In the menu bar choose File, then Add to Dock.';
    return null;
}

function requestInstall() {
    const way = installWay();
    if (way === 'prompt') {
        playButtonSFX();
        const event = app.installPrompt;
        app.installPrompt = null; // Each can be shown once; the browser sends another if it may be asked again
        event.prompt();
        event.userChoice.then(({ outcome }) => {
            if (outcome === 'accepted') requestPersistence();
        });
        return;
    }
    if (!way) return;
    // Apple gives the installed app storage of its own
    const separate = !/Android/.test(navigator.userAgent) && hasSavedGame();
    openModal({
        title: 'Install the game',
        text: way + (separate ? ' The installed app starts without your saved game: export it here, then import it there from Settings.' : ''),
        confirm: separate ? '[export] Export save' : '[check] Got it', run: separate ? exportSave : () => {}, cue: separate ? 'click' : 'close'
    });
}

// --- Keeping saves ---
function refreshPersistence() {
    if (!navigator.storage || !navigator.storage.persisted) return;
    navigator.storage.persisted().then(yes => { app.persisted = yes; }).catch(() => {});
}

// Ask the browser not to clear the game when space runs short. Some show a question, so this
// follows only a press that says the player means to keep the game, and once per visit.
let askedPersistence = false;
function requestPersistence() {
    if (askedPersistence || app.persisted || !navigator.storage || !navigator.storage.persist) return;
    askedPersistence = true;
    navigator.storage.persist().then(yes => { app.persisted = yes; }).catch(() => {});
}

// === VIEWPORT LAYOUT ===
// Every screen is laid out from the live canvas size, and the canvas always matches
// #game-container (the visible viewport minus safe-area insets).
let toastZone = null; // Where the current screen lets notifications appear
let pageAnchors = {}; // First visible item per paged list, so a resize keeps your place

function viewportSize() {
    const el = document.getElementById('game-container');
    return { w: max(1, floor(el.clientWidth)), h: max(1, floor(el.clientHeight)) };
}

function syncViewport() {
    const size = viewportSize();
    // resizeCanvas redraws immediately, which rebuilds the hit targets at the new size
    if (size.w !== width || size.h !== height) resizeCanvas(size.w, size.h);
}

function metrics() {
    const k = constrain(min(max(width, height) / 900, min(width, height) / 560), 1, 1.4);
    return {
        k,
        pad: 8 * k,
        gap: 8 * k,
        btn: 44 * k,
        portrait: height > width,
        short: height < 520
    };
}

// Largest size (down to minSize) at which str fits maxW; truncates as a last resort.
function fitText(str, x, y, maxW, size, minSize = 9) {
    str = String(str);
    textSize(size);
    const natural = wordsWidth(str);
    if (natural > maxW) {
        textSize(max(minSize, size * maxW / natural * 0.97)); // Margin for glyph rounding
        if (wordsWidth(str) > maxW) {
            let chars = iconRuns(str).flatMap(([part, icon]) => icon ? [part] : Array.from(part));
            while (chars.length > 1 && wordsWidth(chars.join('') + '…') > maxW) chars.pop();
            str = chars.join('') + '…';
        }
    }
    drawWords(str, x, y);
}

// The lines str takes at the current text size
function wrapWords(str, w) {
    const lines = [''];
    for (let word of str.match(/(\[[a-z]+\] )?\S+/g) || []) { // An icon stays with its word
        const last = lines[lines.length - 1];
        const next = last ? last + ' ' + word : word;
        if (last && wordsWidth(next) > w) lines.push(word);
        else lines[lines.length - 1] = next;
    }
    return lines;
}

// Word-wrap centred text inside a box, shrinking until it fits.
function fitParagraph(str, box, size, minSize = 8, align = CENTER, from = CENTER) { // from: TOP to start at the top of the box
    let lines = [];
    for (; ; size -= 0.5) {
        textSize(size);
        lines = wrapWords(str, box.w);
        if (lines.length * size * 1.25 <= box.h || size <= minSize) break;
    }
    textAlign(align, CENTER);
    let y = from === TOP ? box.y + size * 0.625 : box.y + box.h / 2 - (lines.length - 1) * size * 0.625;
    for (let line of lines) {
        drawWords(line, align === LEFT ? box.x : box.x + box.w / 2, y);
        y += size * 1.25;
    }
}

// How tall the title bar is, without the gap under it. talking: someone has the title's place.
const TOAST_ROW = 30; // What the talk leaves for the line of information, and for messages
function headerHeight(info, talking = false) {
    const m = metrics();
    if (m.short && !m.portrait) return 32 * m.k; // The same either way, so nothing moves
    return talking ? ((m.portrait ? 96 : 72) + 4 + TOAST_ROW) * m.k : (info ? 52 : 32) * m.k;
}

// A talk in place of the title, with the information beside it in short windows and under it in others
function drawTalkingHeader(info, area) {
    const m = metrics();
    const used = headerHeight(info, true);
    const beside = m.short && !m.portrait;
    const strip = beside ? { x: area.x, y: area.y - 6 * m.k, w: area.w * 0.65, h: 44 * m.k }
        : { x: area.x + max(0, area.w - 680 * m.k) / 2, y: area.y, w: min(area.w, 680 * m.k), h: used - (TOAST_ROW + 4) * m.k };
    const side = beside ? { x: strip.x + strip.w + m.gap, y: strip.y + 2, w: area.w - strip.w - m.gap, h: strip.h - 4 }
        : { ...strip, y: area.y + used - TOAST_ROW * m.k, h: TOAST_ROW * m.k };
    drawStoryStrip(strip, true);
    push();
    textFont(UI_FONT);
    textStyle(NORMAL);
    fill(...UI.soft);
    fitParagraph(info || '', side, 15 * m.k, 10);
    pop();
    toastZone = { ...side, max: 1 };
    return { x: area.x, y: area.y + used + m.gap, w: area.w, h: area.h - used - m.gap };
}

// Title bar shared by the full-screen menus. Returns the free area beneath it.
function drawHeader(title, info, box = null) {
    const m = metrics();
    const area = box || { x: m.pad, y: m.pad, w: width - m.pad * 2, h: height - m.pad * 2 };
    if (!box && storyStrip()) return drawTalkingHeader(info, area);
    const stacked = info && (m.portrait || !m.short);
    const titleH = 32 * m.k;
    const headerH = headerHeight(info);
    const titleW = info && !stacked ? area.w * 0.45 : area.w;

    push();
    noStroke();
    textStyle(NORMAL);
    textFont(TITLE_FONT);
    const wide = min(titleW, (textSize(29 * m.k), textWidth(title)));
    if (!box) {
        drawPlank(0, area.y + headerH + m.gap * 0.35, 'walnut');
        fill(...UI.brass, 150);
        rect(0, area.y + headerH + m.gap * 0.35 - 1.5, width, 1.5);
        const leaf = 20 * m.k, span = leaf * CARVED.w / CARVED.h; // Only where there is room beside the words
        if (info && !stacked) {
            textFont(UI_FONT);
            textSize(15 * m.k);
            const left = area.x + wide, right = area.x + area.w - min(area.w * 0.53, wordsWidth(info));
            textFont(TITLE_FONT);
            if (right - left > span * 2.8) drawCarving((left + right) / 2, area.y + titleH / 2, leaf, 0);
        } else if (area.w - wide > span * 2.6) drawCarving(width / 2, area.y + titleH / 2, leaf, wide / 2 + 8 * m.k);
    }
    fill(...UI.ink);
    textAlign(info && !stacked ? LEFT : CENTER, CENTER);
    fitText(title, info && !stacked ? area.x : area.x + area.w / 2, area.y + titleH / 2, titleW, 29 * m.k, 12);
    if (info) {
        textFont(UI_FONT);
        fill(...UI.soft);
        textAlign(stacked ? CENTER : RIGHT, CENTER);
        fitText(info, stacked ? area.x + area.w / 2 : area.x + area.w,
            area.y + (stacked ? titleH + 11 * m.k : titleH / 2), stacked ? area.w : area.w * 0.53, 15 * m.k);
    }
    pop();

    // Notifications cover the title only, never a control
    toastZone = { x: area.x, y: area.y, w: titleW, h: titleH, max: 1 };
    const used = headerH + m.gap;
    return { x: area.x, y: area.y + used, w: area.w, h: area.h - used };
}

// Fit cards of at least minW x minH into area; whatever does not fit goes on further pages.
function gridLayout(area, count, minW, minH, maxW, maxH) {
    const gap = metrics().gap;
    const maxCols = max(1, floor((area.w + gap) / (minW + gap)));
    const maxRows = max(1, floor((area.h + gap) / (minH + gap)));
    let cols = maxCols, rows = maxRows;
    if (count <= maxCols * maxRows) {
        cols = min(maxCols, max(1, count));
        // Prefer an even grid (6 items as 3x2, not 5+1)
        for (let c = cols; c >= 1; c--) {
            if (count % c === 0 && count / c <= maxRows) { cols = c; break; }
        }
        rows = max(1, ceil(count / cols));
    }
    const w = min(maxW, (area.w - gap * (cols - 1)) / cols);
    const h = min(maxH, (area.h - gap * (rows - 1)) / rows);
    const x0 = area.x + (area.w - cols * w - gap * (cols - 1)) / 2;
    const y0 = area.y + (area.h - rows * h - gap * (rows - 1)) / 2;
    const perPage = cols * rows;
    return {
        perPage,
        pages: max(1, ceil(count / perPage)),
        cell: i => ({ x: x0 + (i % cols) * (w + gap), y: y0 + floor(i / cols) * (h + gap), w, h })
    };
}

// Items visible on the current page of a list, as {index, cell} pairs.
function pageOf(key, count, grid) {
    const page = constrain(floor((pageAnchors[key] || 0) / grid.perPage), 0, grid.pages - 1);
    const items = [];
    for (let i = page * grid.perPage; i < min(count, (page + 1) * grid.perPage); i++) {
        items.push({ index: i, cell: grid.cell(i - page * grid.perPage) });
    }
    return { page, items };
}

function footerArea() {
    const m = metrics();
    const w = min(width - m.pad * 2, 720 * m.k);
    return { x: (width - w) / 2, y: height - m.pad - m.btn, w, h: m.btn };
}

// Bottom row: Back, an optional main action, then Prev, the page count and Next.
// back and main are { label, action }, plus id for main.
function drawFooter(grid, page, key, back, main) {
    const m = metrics();
    const f = footerArea();
    const paged = grid && grid.pages > 1;
    const items = []; // [width share, draw]
    const button = (share, make) => items.push([share, make]);
    const add = c => button(c.share, (x, w) => {
        const btn = new Button(x, f.y, w, f.h, c.label, c.action, c.look, c.id);
        if (c.enabled === false) btn.enabled = false;
        btn.dimmed = btn.locked = !!c.dimmed;
        btn.strain = c.strain || '';
        buttons.push(btn);
    });

    if (back) add({ share: 1.3, look: 'quiet', id: 'escape', ...back });
    if (main) add({ share: 1.6, look: 'primary', ...main });
    if (paged) {
        const turn = (id, label, target) => add({
            share: 1, id, label, look: 'secondary', enabled: target >= 0 && target < grid.pages,
            action: () => {
                playButtonSFX('tab');
                pageAnchors[key] = target * grid.perPage;
            }
        });
        turn('prev', '[prev] Prev', page - 1);
        button(1, (x, w) => { // Page count, between the buttons that change it
            push();
            noStroke();
            fill(...UI.walnut);
            rect(x, f.y, w, f.h - 2, 8);
            drawGrain(x, f.y, w, f.h - 2, 8, 'board');
            textFont(UI_FONT);
            textAlign(CENTER, CENTER);
            textStyle(NORMAL);
            fill(...UI.soft);
            fitText('Page', x + w / 2, f.y + f.h * 0.28, w - 8, 11 * m.k);
            textStyle(BOLD);
            fill(...UI.ink);
            fitText(`${page + 1} / ${grid.pages}`, x + w / 2, f.y + f.h * 0.65, w - 8, 16 * m.k);
            pop();
        });
        turn('next', 'Next [next]', page + 1);
    }

    const shares = items.reduce((sum, [share]) => sum + share, 0);
    const unit = min(170 * m.k, (f.w - m.gap * (items.length - 1)) / shares);
    let x = f.x + (f.w - unit * shares - m.gap * (items.length - 1)) / 2;
    for (let [share, make] of items) {
        make(x, share * unit);
        x += share * unit + m.gap;
    }
}

// state: a CARD_STATES name
function drawCard(r, state = 'plain') {
    const look = CARD_STATES[state];
    noStroke();
    if (!look.dashed) {
        fill(0, 0, 0, 90);
        rect(r.x, r.y + 3, r.w, r.h, 10);
    }
    if (look.dashed) {
        fill(...UI[look.fill], 228);
        rect(r.x, r.y, r.w, r.h, 10);
    } else drawSurface(r.x, r.y, r.w, r.h, 10, UI[look.fill], UI.grain);
    noFill();
    stroke(...UI[look.edge]);
    strokeWeight(look.weight);
    if (look.dashed) drawingContext.setLineDash([7, 5]);
    rect(r.x + look.weight / 2, r.y + look.weight / 2, r.w - look.weight, r.h - look.weight, 9);
    drawingContext.setLineDash([]);
    noStroke();
}

// A panel cut from one material, with its own edges. edge: a UI name, to draw the eye to it
function drawBoard(r, name, edge = 'edge') {
    noStroke();
    fill(0, 0, 0, 110);
    rect(r.x, r.y + 4, r.w, r.h, 10);
    const art = boardArt(name, r.w, r.h);
    if (art) drawingContext.drawImage(art, onPixel(r.x), onPixel(r.y), art.width / surfaceDensity(), art.height / surfaceDensity());
    else {
        fill(...(name === 'kraft' ? PAPER.surface : name === 'spruce' ? UI.surface : UI.walnut));
        rect(r.x, r.y, r.w, r.h, 10);
    }
    const marked = edge !== 'edge', weight = marked ? 2 : 1.5;
    noFill();
    stroke(...UI[edge]);
    strokeWeight(weight);
    rect(r.x + weight / 2, r.y + weight / 2, r.w - weight, r.h - weight, 9);
    noStroke();
}

// Potted plant, base at (x, y), roughly 60 * s tall.
function drawMiniPlant(x, y, s, leafColor) {
    push();
    translate(x, y);
    scale(s);
    fill(139, 90, 43);
    stroke(101, 67, 33);
    strokeWeight(1);
    ellipse(0, -5, 32, 14);
    rect(-16, -10, 32, 10, 3);
    stroke(100, 130, 90);
    strokeWeight(3);
    line(0, -10, 0, -40);
    noStroke();
    fill(...leafColor);
    translate(0, -18);
    for (let j = 0; j < 5; j++) {
        push();
        rotate(map(j, 0, 4, -PI / 2, PI / 2));
        beginShape();
        vertex(0, -38);
        vertex(6, -31);
        vertex(7, -24);
        vertex(4, -18);
        vertex(0, -12);
        vertex(-4, -18);
        vertex(-7, -24);
        vertex(-6, -31);
        endShape(CLOSE);
        pop();
    }
    pop();
}

// === STORY ===
// Earl "Cornbread" Mercer runs a fictional crew on a fictional Michigan farm, and shows new growers
// round it. Story mode is a choice made with each new game: the rules are the same in Free Grow, and
// Earl keeps quiet there. All that is remembered is in player.story, inside the normal save:
// { mode, step: of the tour, or null, replay, seen: one-time talks and scenes, choices, milestones,
// clues: { id: the day it was found, or null }, last }. The chapters follow from what has been seen.
// Ids of steps, talks, scenes, clues and milestones are saved, so never rename them.
//
// Everyone talks on a strip with a place of its own: above the plants in the field and the barn, and in
// place of the title in the Store, the lab and at trimming. It covers no control and holds nothing up.
// Only a talk that wants an answer has a dialog, which is put away first.
// The campaign's own scenes have a screen to themselves: see CUTSCENES.
let storyPick = 'story'; // For the next new game
let storyLine = 0; // How far into the lines on show. After a reload a talk starts over.
let storyPart = 0; // And into a line that is too long for the strip, see stripParts()
let storyTalk = null; // The one-time talk on the strip: an entry of STORY_TALKS
let storyShownAt = { key: null, at: 0 };

// Everyone who speaks. A line is Earl's unless it says who: see says(). fifth: what the fifth picture on
// their sheet of expressions shows. The first four are the same for everybody: see MOODS.
const CAST = {
    earl: { name: 'Earl', title: 'Earl “Cornbread” Mercer', mark: 'EM', fifth: 'stoned' },
    qiao: { name: 'Qiao Ren', title: 'Qiao Ren, Third Wave', mark: 'QR', fifth: 'calculating' },
    lamps: { name: 'Third Wave crew', title: 'Third Wave, on lamps', mark: '3W', fifth: 'alarmed' },
    boxes: { name: 'Third Wave crew', title: 'Third Wave, on boxes', mark: '3W', fifth: 'shifty' },
    sunny: { name: 'Sunny', title: 'Sunny the Hippie', card: 'Sunny the Hippie', mark: 'S', fifth: 'stoned' },
    darnell: { name: 'Darnell', title: 'Darnell, Top Shelf Co.', mark: 'D', fifth: 'skeptical' },
    marty: { name: 'Marty', title: 'Marty, Lamplight Smokes', mark: 'M', fifth: 'flustered' },
    nina: { name: 'Nina', title: 'Nina Pike, Depot Street', card: 'Nina Pike', mark: 'N', fifth: 'reluctant' },
    trent: { name: 'Trent', title: 'Trent, 22, “people ask”', mark: 'T', fifth: 'confused' },
    gray: { name: 'Mrs. Gray', title: 'Mrs. Gray', mark: 'G', fifth: 'concerned' },
    hand: { name: 'You', title: 'You, the farmhand', mark: 'You', fifth: 'startled' },
    june: { name: 'Grandma June', title: 'Grandma June, Frost Cellar', mark: 'J', fifth: 'unimpressed' },
    lin: { name: 'Mrs. Lin', title: 'Mrs. Lin, Main Street', mark: 'ML' }, // No picture of her yet: the rooster off her boxes stands for her
    kid: { name: 'Kid at the gate', title: 'Kid at the gate, “41”', mark: '?', fifth: 'caught' }
};
const castArt = {}; // By who: { whole, face }, once loaded
const MOODS = ['normal', 'excited', 'angry', 'bored']; // In the order of a sheet
// mood: one of MOODS, or the speaker's fifth. Left out, or not theirs, it is normal.
const says = (by, text, mood = 'normal') => ({ by, text, mood });
// A line may be written as its text, as [text, mood], or as says()
const spoken = (line, by = 'earl') => typeof line === 'string' ? says(by, line) : Array.isArray(line) ? says(by, ...line) : line;

function newStory(mode = 'free') {
    return { mode, step: null, replay: false, seen: [], choices: {}, milestones: {}, clues: {}, last: 0 };
}

const STORY_MILESTONES = [ // stat: of player.achievements, which has counted these since before there was a story
    { id: 'tour', name: 'Learned the ropes from Earl', icon: 'select' },
    { id: 'harvest', name: 'Brought in a harvest', icon: 'harvest', stat: 'harvests' },
    { id: 'sale', name: 'Made the first sale', icon: 'sell', stat: 'sales' },
    { id: 'hybrid', name: 'Bred a strain of your own', icon: 'breed', stat: 'hybrids' },
    { id: 'frost', name: 'Brought in a FROST+ plant', icon: 'frost', stat: 'frostHarvests' },
    { id: 'challenge', name: 'Told Earl he was wrong', icon: 'info' },
    { id: 'trust', name: 'Heard Earl out', icon: 'done' },
    // Against Third Wave: see sellBatch(). They ask for nothing the market did not already pay for.
    { id: 'quality', name: 'Quality: a sale to Darnell or Nina', icon: 'quality' },
    { id: 'reliable', name: 'Reliable: filled a whole order', icon: 'order', stat: 'ordersFilled' },
    { id: 'rare', name: 'Rare: sold a strain of your own', icon: 'plant' },
    { id: 'market', name: 'Won the town back', icon: 'buyer' },
    { id: 'meteor', name: 'Found what fell', icon: 'meteor' },
    { id: 'finale', name: 'Held the market', icon: 'done' }
];

// --- The campaign: Black Spruce Hollow ---
// CUTSCENES: full-screen scenes, a card at a time. A card is { art: [picture, cell], by, text, mood }. by is
// of CAST, or null for the narrator. mood: as for says(). Without art, whoever speaks is the picture. frame, whole, stand: see
// drawScenePicture(). inspect: pieces of evidence to look at, each a card with a name. Keep a card under
// about 170 characters: it has to fit beside its picture in a short window.
// Earl blames people he has not met. He is wrong each time, somebody says so, and what settles who it
// was is the mark on the boxes and three people who saw the man. Keep it that way round.
const card = (art, cell, by, text, mood = 'normal') => ({ art: art && [art, cell], by, text, mood });
const WHAT_WINS = [
    card('carton', 3, 'earl', 'He’s cheap. That’s the whole of the deal, and I ain’t going to race him down to it.', 'angry'),
    card('prologue', 3, 'earl', 'We win folks back three ways: quality, whole orders filled, and a strain he hasn’t got. I wrote it down under Milestones. Story, in the Pause menu.')
];
// What Mrs. Gray lays on the table. Each can be looked at, in any order or not at all: the card after it says
// what it comes to. Together they tie the man, the boxes and the van to Third Wave.
const EVIDENCE = [
    { name: 'Carton seal', whole: true, frame: [0.26, 0, 0.48, 0.48], ...card('carton', 1, null, 'Three green waves in a ring, stamped inside the lid. The same as on Marty’s box, and Nina’s, and Trent’s.') },
    { name: 'Invoice', whole: true, ...card('evidence', 0, 'gray', 'Boxes, lamps, rent and the van. He signed for all of it, and Third Wave paid for all of it. He never had to turn a profit.') },
    { name: 'Van photo', whole: true, ...card('evidence', 1, 'gray', 'Friday, ten past five in the morning. That’s him, that’s his clipboard, and that’s their name on the van.') }
];
const SCENES = {
    prologue: [
        card('prologue', 0, null, 'Spring, 1973. A prisoner exchange, a long flight, and a runway somebody had taken the trouble to sweep.'),
        card('prologue', 0, null, 'Earl Mercer was twenty-four. For four of those years he had lived in a room he could cross in five steps.'),
        card('prologue', 0, 'earl', 'They clapped. I didn’t know what to do with my hands. It’d been a while since they were mine to do things with.', 'bored'),
        card('prologue', 0, 'earl', 'A man with a form asked me what I wanted. I said a door I could open.'),
        card('prologue', 1, null, 'He found one in northern Michigan, on forty acres nobody else would have. Black Spruce Hollow.'),
        card('prologue', 1, 'earl', 'Seeds in after the last frost, and out in the field with ’em till fall. Fifty-some years, and I never got tired of watching them come up.'),
        card('prologue', 2, 'earl', 'Then the snow comes, and you move the whole business into the barn and keep the lamps lit till spring.'),
        card('prologue', 2, 'earl', 'Out in the warm, in for the cold. It ain’t a complicated life. I’d had a complicated one.')
    ],
    hired: [
        card('prologue', 2, null, 'Then the weather quit keeping its appointments. Frost in June. Rain from the side. One year had two Aprils and no May.'),
        card('prologue', 3, null, 'And one morning there was nothing on the order board but hooks.'),
        card('prologue', 3, 'earl', 'I used to have to go out and buy more hooks.', 'bored'),
        card('prologue', 3, 'hand', 'Maybe they’re just late.'),
        card('prologue', 3, 'earl', 'Folks who’ve bought from me for thirty years ain’t late. They’re buying from somebody else.', 'angry'),
        card('prologue', 3, 'earl', 'I can’t lose this place. I don’t know how to be anywhere else.', 'bored'),
        card('prologue', 3, 'earl', '...You know how to water a plant?'),
        card('prologue', 3, 'hand', 'I know where the water is.', 'bored'),
        card('prologue', 3, 'earl', 'That’s more than the last one. You’re hired. First shift’s now. Be civil to the tractor.')
    ],
    carton: [
        { ...card('carton', 0, 'marty', 'Don’t take this personal, Earl. Somebody’s been dropping these off. Same weight as yours. Half the price.', 'flustered'), beats: [['carton', 250]], hold: 700 },
        card('carton', 1, null, 'A plain white takeout carton. Three green waves in a ring. Inside it was mostly stems, and damp.'),
        card('carton', 0, 'earl', 'That’s a takeout box. So it’s them at the Chinese place on Main. I knew it. I never did trust that outfit.', 'angry')
    ],
    cartonPush: [
        card('carton', 0, 'earl', '...It’s a box.', 'bored'),
        card('carton', 0, 'marty', 'Mrs. Lin’s boxes have a rooster on them, Earl. You’ve eaten out of four hundred. She asked after your knee.'),
        card('carton', 0, 'earl', 'I know what they look like. I heard myself. That was a rotten thing to say about somebody who asks after my knee.', 'bored'),
        card('carton', 1, 'hand', 'So we find out who has seen this mark, and we ask them.', 'bored')
    ],
    cartonAgree: [
        card('carton', 0, 'marty', 'Mrs. Lin? Her boxes have a rooster on them, Earl. You’ve eaten out of four hundred. She asked after your knee.', 'flustered'),
        card('carton', 0, 'earl', '...She did? Then that was a rotten thing for me to say. Strike it.', 'bored'),
        card('carton', 1, 'hand', 'So we find out who has seen this mark, and we ask them.', 'bored')
    ],
    nina: [
        card('carton', 2, null, 'Nina keeps the shop on Depot Street. Two of her shelves used to have Earl’s name on them.'),
        card('carton', 2, 'nina', 'Same mark, see? There’s a van, every Friday. He wants the whole shelf, cash up front, or he drives on.'),
        card('carton', 2, 'hand', 'Did he say who he was?'),
        card('carton', 2, 'nina', 'He said “Friday.”', 'bored'),
        card('carton', 2, 'nina', 'The June frost took out my grower. I had bare shelves, two people on payroll, and a landlord who doesn’t accept weather.', 'reluctant'),
        card('carton', 2, 'nina', 'So I took it. My lab tests everything I sell. I didn’t send them that, because I already knew. That’s the part I’m not proud of.', 'reluctant'),
        card('carton', 2, 'earl', 'Rent’s due whether or not my plants are pretty. I’d have taken it too.', 'bored'),
        card('carton', 2, 'nina', 'You’d have haggled.', 'bored')
    ],
    trent: [
        card(null, 0, 'trent', 'Half price, right? So I ran it. Then I ran it again. At that number he loses money on every single box.', 'confused'),
        card(null, 0, 'hand', 'Who does?'),
        card(null, 0, 'trent', 'Tall guy. Long black coat, glasses, clipboard. Writes everything down. I asked for a receipt and he looked at me like I’d asked for a kidney.'),
        card('carton', 1, null, 'The same carton. The same three waves.'),
        card(null, 0, 'earl', 'That’s three people and three boxes, and not one of ’em guessing. Which is more than I can say for me.', 'bored')
    ],
    rival: [
        { ...card('carton', 3, null, 'Friday. They followed the van, a good way back, to a warehouse behind the rail yard.'), bed: 'vent', hold: 600 },
        { ...card('warehouse', 0, 'qiao', 'I don’t need the best crop in Michigan. I need the cheapest shipment this town can get on Friday.', 'calculating'), bed: 'vent' },
        { ...card('warehouse', 0, 'lamps', 'One of the lamps went out.', 'alarmed'), bed: 'vent' },
        { ...card('warehouse', 0, 'qiao', 'Turn the boxes around. We’ll load from the other side.', 'bored'), bed: 'vent', beats: [['carton', 500]] },
        { ...card('carton', 3, null, 'Long coat, glasses, clipboard. Cartons to the ceiling, three green waves on every one. On the van, “Third Wave.” On the lease, Qiao Ren.'), bed: 'vent' },
        card('carton', 3, 'earl', 'So I was right. I said from the start it’d be one of them.', 'angry')
    ],
    rivalPush: [
        card('carton', 3, 'earl', '...One man, with a clipboard. Nina saw him, Trent saw him, and the boxes match. That’s what we know. The rest was me.', 'bored'),
        card('prologue', 3, 'earl', 'I did a long stretch on account of what somebody reckoned I was. You’d think I’d be slower to do it to other folks.', 'bored'),
        ...WHAT_WINS
    ],
    rivalAgree: [
        card('carton', 3, 'earl', '...I did. And she asked after my knee. I owe that woman an apology, and a proper tip.', 'bored'),
        card('carton', 3, 'hand', 'What we’ve got is a van, a coat and a thousand matching boxes. That’s him. It isn’t anybody else.'),
        ...WHAT_WINS
    ],
    won: [
        { ...card('warehouse', 0, 'qiao', 'Cut the price again.', 'angry'), bed: 'vent' },
        { ...card('warehouse', 0, 'lamps', 'Any lower, boss, and we’re paying them.', 'alarmed'), bed: 'vent' },
        { ...card('warehouse', 0, 'qiao', '...Then water something.', 'bored'), bed: 'vent' },
        card('prologue', 1, 'earl', 'Hear that? No, me neither. Nobody’s asked me about his price all week. I had to go and buy hooks.', 'excited'),
        // He says it to her face, and does not get a joke in until she has let him off
        card('epilogue', 3, null, 'That left one call to make. Main Street, after the lunch rush. Earl had a jar in one hand and his hat in the other.'),
        { ...card('epilogue', 3, 'earl', 'Mrs. Lin, when those white boxes turned up I said they were yours. I didn’t ask anybody. I just said it, out loud, in a shop.', 'bored'), stand: true },
        card('epilogue', 3, 'lin', 'I heard. Marty is not a quiet man.'),
        { ...card('epilogue', 3, 'earl', 'It was wrong, and it was rotten, and you’ve never been anything but good to me. I’m sorry.', 'bored'), stand: true },
        card('epilogue', 3, 'lin', 'All right, Earl. Next time, look for the rooster. Now sit. How is the knee?'),
        card('prologue', 1, 'earl', 'She kept the jar and sent me home with soup. I’m not sure I came out ahead on the apology.'),
        card('evidence', 2, 'earl', 'One thing bothers me. A man who sells at half price ought to be broke by now. Somebody’s paying for all those lamps.', 'bored')
    ],
    // Earl is out there on account of Sunny's question. The stone comes down by a seed he put in himself.
    meteorNight: [
        { ...card('meteor', 0, null, 'Sunny went home, but the question stayed. That night Earl took a flashlight out to the cow pasture.'), bed: 'crickets' },
        { ...card('meteor', 0, 'earl', 'I’m not looking for mushrooms. I’m checking the fence. A man can check a fence.'), bed: 'crickets' },
        { ...card('meteor', 0, 'earl', 'And I put a seed in by that end post this afternoon. I’m checking on that, too.'), bed: 'crickets' },
        { ...card('meteor', 0, null, 'Then the cow looked up.'), streak: true, hold: 800 },
        card('meteor', 1, 'earl', 'That ain’t a plane.', 'excited'),
        { ...card('meteor', 2, null, 'It came down past the fence, an arm’s length from the end post. The ground jumped. Everything on the farm was still standing.'), beats: [['impact', 250]], hold: 1100 },
        card('meteor', 2, 'earl', 'That’s right where I put my seed.', 'angry'),
        card('meteor', 2, 'hand', 'It’s still glowing. One of us ought to go and look.', 'startled')
    ],
    meteorSprout: [
        card('meteor', 3, null, 'The stone was blue, and still warm. Beside it, where the seed had gone in, stood a sprout. It was purple, and it had frost on it.'),
        card('meteor', 3, 'earl', 'That was an ordinary seed. I know, because I’m the one who paid ordinary for it.'),
        card('meteor', 3, 'hand', 'It was a satellite, Earl. Some piece of one. And seeds come up. It’s what they do.', 'bored'),
        card('meteor', 3, 'earl', 'I’m not saying aliens. I’m saying I built that hill out of mashed potatoes at supper, and I couldn’t tell you why.', 'stoned'),
        card('meteor', 3, 'earl', 'If it comes back and plays us five notes, you’re answering it. Now get her in a tray. I think she’s growing while we stand here.', 'excited')
    ],
    // Third Wave is a made-up network. It is a name on paperwork and never a people: nobody in here says otherwise.
    gray: [
        { ...card('reveal', 0, null, 'Earl kept an evening free. At sundown a dark wagon rolled up the lane, and there was no sound but the gravel.'), beats: [['gravel', 100], ['cardoor', 1350]], hold: 1200 },
        card('reveal', 0, 'hand', 'Is that the buyer?', 'startled'),
        card('reveal', 1, 'gray', 'Mr. Mercer. You still leave the door open.', 'excited'),
        card('reveal', 1, 'earl', 'Mrs. Gray. She used to come by every fall for one jar, and ask me who else was buying. I figured she was lonely.'),
        card(null, 0, 'gray', 'I’m with the CIA. He knew that. I’m telling you, so that nobody has to act surprised later.'),
        { ...card('reveal', 2, 'gray', 'Qiao Ren rents a warehouse. Somebody else pays for it. Don’t take my word. Look.'), beats: [['dossier', 120]], hold: 500, whole: true, inspect: EVIDENCE },
        card('reveal', 2, 'gray', 'None of it is his money. Third Wave is an international terrorist network. It washes cash through fronts like him, and your town was the laundry.', 'angry'),
        card('reveal', 3, 'hand', 'So every half-price box...', 'startled'),
        card('reveal', 3, 'gray', 'Helped pay for something worse. Yes.', 'concerned'),
        card(null, 0, 'nina', 'I signed for those boxes.', 'reluctant'),
        card('reveal', 3, 'gray', 'You also told these two about Fridays, Ms. Pike. That’s how we found the van.', 'excited'),
        card('reveal', 3, 'earl', 'And here I’d been thinking the man was just bad at math.', 'bored'),
        card('reveal', 3, 'gray', 'The warehouse is my job. Yours is an order. Top grade, all of it, on time. Show me Black Spruce Hollow can hold its market.'),
        // She has gone. Played straight: nobody explains what the door is for
        card('prologue', 2, null, 'She went out the way she came in. For a while nobody touched the coffee.'),
        card('evidence', 2, 'hand', 'She said you knew. About the CIA.'),
        card('evidence', 2, 'earl', 'I knew. I liked it better when she was lonely. I figured that made two of us.', 'bored'),
        card('evidence', 2, 'hand', 'You want me to get the door? It’s cold out.'),
        card('evidence', 2, 'earl', 'I know it is. Leave it a minute.', 'bored')
    ],
    epilogue: [
        card('reveal', 1, 'gray', 'It’s all there, and it’s all what the label says. You’d be surprised how rare that is in my work.', 'excited'),
        card('reveal', 3, 'hand', 'And Qiao?'),
        card('reveal', 3, 'gray', 'Talking, since noon. He kept very good notes.', 'bored'),
        card('reveal', 3, 'gray', 'His warehouse goes dark tonight. So do two offices that never read a thing they signed. The rest of Third Wave will take me longer.'),
        { ...card('epilogue', 0, null, 'She left at sundown, with the wagon a good deal lower on its springs.'), beats: [['gravel', 300]], hold: 900 },
        card('epilogue', 0, 'earl', 'That’s the first time I ever heard the engine.', 'bored'),
        { ...card('epilogue', 1, null, 'Friday came up cold behind the rail yard. No van, no violet light. All of the lamps were out.'), hold: 700 },
        { ...card('epilogue', 2, null, 'The barn board filled up. Nobody in town has asked for a half-price box since, and somebody had clipped a new order over the last one.'), hold: 700 },
        card('epilogue', 2, 'earl', 'A man with a form asked me once what I wanted, and I said a door I could open. Turns out I also wanted folks to come in through it.'),
        card('epilogue', 2, 'earl', 'All right, that’s enough of that. The trays don’t care who won, and there’s an order on the board.')
    ]
};

const CLUES = [
    { id: 'carton', name: 'The half-price box', icon: 'carton', text: 'Plain white takeout carton, three green waves in a ring. It isn’t Mrs. Lin’s: hers have a rooster.' },
    { id: 'nina', name: 'Nina’s Fridays', icon: 'handshake', text: 'The same mark. A van every Friday. The whole shelf, cash up front, and no name.' },
    { id: 'trent', name: 'Trent’s arithmetic', icon: 'gauge', text: 'The same box. A tall man in a long black coat, with glasses and a clipboard. He loses money on every sale.' },
    { id: 'warehouse', name: 'Behind the rail yard', icon: 'clipboard', text: 'The coat, the clipboard, and a wall of those cartons. Third Wave on the van, Qiao Ren on the lease.' },
    { id: 'dossier', name: 'Mrs. Gray’s dossier', icon: 'folder', text: 'Qiao’s warehouse is one front of many. Third Wave is a terrorist network that hides behind companies and bought officials.' }
];

// A chapter is over once all its scenes have been seen. hint: what brings on the next one. side: when one
// that stands beside the others opens, as they do not wait for it.
const talkFirst = () => player.story.mode === 'story' ? 'Waiting in the field' : 'Turn Earl’s talk on, under Milestones';
const CHAPTERS = [
    { name: 'Black Spruce Hollow', scenes: ['prologue'], about: 'How Earl came home, and what he did about it.', hint: talkFirst },
    { name: 'First Shift', scenes: ['hired'], about: 'Strange weather, empty hooks and a new farmhand.', hint: talkFirst },
    { name: 'Half Price', scenes: ['carton'], about: 'A white box on Marty’s counter, and a wrong guess.', hint: () => 'Open the Market, in the Store' },
    { name: 'Same Box Twice', scenes: ['nina', 'trent'], about: 'Two buyers who have seen the same man.',
        hint: () => `${talked('nina') ? 'Another buyer' : 'A buyer'} has seen that box. Make a sale, then open the Market another day` },
    { name: 'Third Wave', scenes: ['rival'], about: 'Where the boxes come from.', hint: () => 'The accounts agree. Give it a day or two in the field' },
    { name: 'Out by the Cow Pasture', scenes: ['meteor-night', 'meteor-sprout'], about: 'What came down by the fence, and what came up beside it.', side: () => talked('carton'),
        hint: () => meteorWaits() ? 'Go and look. Investigate, outdoors or in the Field Journal' : sunnyAsked() ? 'Be in the field or the barn at night' : 'Sunny has a question. Take his job, under The Plugs in the Market' },
    { name: 'Back at the Gate', scenes: ['rival-won'], about: 'The hooks fill up again.',
        hint: () => `Won back ${['quality', 'reliable', 'rare'].filter(reached).length} of 3: quality, a whole order, a strain of your own` },
    { name: 'Who Pays for the Lamps', scenes: ['gray', 'epilogue'], about: 'An old acquaintance, a dossier, and one more order.',
        hint: () => talked('gray') ? `Mrs. Gray wants an order filled. ${GRAY.job.name}, under The Plugs` : player.plugs.invite !== null ? 'The invitation came. Give it a day, in the field' : `${PLUGS.filter(({ id }) => plugOf(id).loyal !== null).length} of ${PLUGS.length} Plugs are loyal. Somebody is counting` }
];
const chapterOver = ({ scenes }) => scenes.length > 0 && scenes.every(talked);
Object.assign(SCENES, { 'rival-won': SCENES.won, 'meteor-night': SCENES.meteorNight }); // By the id of its talk, for the chapter's picture

// --- The tour ---
// A step with does is over once that has really happened, see storyDid(). Until then its control is
// ringed: aim gives ids, best first. Without does, or when can() says it is not possible now, as in
// a replay with nothing ripe, there is a Next button. prime: what the first tour arranges for the step.
// inStore: what is said of it there.
const anyPlant = test => plants.some(test);
const canFeed = name => player.inventory.nutrients[name] >= 5 && anyPlant(p => p.nutrients[name] < 99.5);
const trayOf = test => `plant-slot-${max(0, plants.findIndex(test))}`;
const aimCare = (id, test = () => true) => selectedPlant && test(selectedPlant) ? [id, 'more'] : [trayOf(test)];
const inFlower = plant => plant.stage === 'flowering';
const TOUR = [
    { id: 'hello', lines: () => [['Welcome to the Cornbread Mafia. Sounds bigger on paper. In person it’s me, a cat, and a tractor that starts when it feels respected.', 'excited'],
        ...(player.story.replay ? ['Going round again? Good. I’ve forgotten most of it myself. We’ll use whatever you’ve got growing.']
            : ['The young plant in the first tray is yours. The runt beside her is mine. We’ll practise on the pair of them.'])] },
    { id: 'select', does: 'select', can: () => plants.length > 0, aim: () => ['plant-slot-0'],
        lines: () => ['Pick your plant in the first tray. She’s got a whole panel telling you what’s wrong. I had to learn by looking disappointed at mine.'],
        otherwise: 'Nothing planted just now. When there is, pick a plant and her panel tells you what’s wrong.' },
    { id: 'water', does: 'water', can: () => player.inventory.water >= 10 && anyPlant(p => p.water < 99.5), aim: () => aimCare('water', p => p.water < 99.5),
        lines: () => ['Check the water gauge on her panel, then press Water. You’re watering a plant. You ain’t putting out the barn.'],
        otherwise: 'Nobody’s thirsty, or you’re out of water. Either way: gauge first, then Water.' },
    { id: 'nitrogen', does: 'nitrogen', can: () => canFeed('nitrogen'), aim: () => aimCare('nitrogen', p => !inFlower(p) && p.nutrients.nitrogen < 99.5 || plants.every(inFlower)),
        lines: () => [`N is for leafy growth. Hold it at ${FEED_ROLE.least}% or more while she’s young and she grows faster. Press Feed N.`],
        otherwise: `N is for leafy growth. Hold it at ${FEED_ROLE.least}% or more while a plant is young.` },
    { id: 'phosphorus', does: 'phosphorus', can: () => canFeed('phosphorus'), aim: () => aimCare('phosphorus', p => inFlower(p) || !anyPlant(inFlower)),
        lines: () => [`P is for flowering. ${anyPlant(inFlower) ? 'Pick the one in flower and press Feed P.' : 'Press Feed P.'} ${FEED_ROLE.least}% or more when she ripens means heavier buds.`],
        otherwise: `P is for flowering. ${FEED_ROLE.least}% or more when a plant ripens means heavier buds.` },
    { id: 'potassium', does: 'potassium', can: () => canFeed('potassium'), aim: () => aimCare('potassium'),
        lines: () => [`K makes a plant tough. At ${FEED_ROLE.least}% or more, new pests and frost do her less harm. Press Feed K.`],
        otherwise: `K makes a plant tough. At ${FEED_ROLE.least}% or more, new pests and frost do her less harm.` },
    { id: 'pests', does: 'pesticide', can: () => player.inventory.pesticide >= 1 && anyPlant(p => p.pests > 0), aim: () => aimCare('pesticide', p => p.pests > 0),
        prime: () => {
            const plant = plants.find(p => !inFlower(p)) || plants[0];
            if (!plant) return;
            plant.pests = max(plant.pests, 34);
            plant.calculateHealth();
        },
        lines: () => [['Bugs on the leaves, and “Pests” on her card. That’s customers who ain’t paying. Pick her and press Spray.', 'angry']],
        otherwise: 'No pests today. You’ll see bugs on the leaves and “Pests” on the card. Pick that plant and press Spray.' },
    { id: 'ripe', does: 'harvest', can: () => anyPlant(p => p.stage === 'harvest'), aim: () => aimCare('harvest', p => p.stage === 'harvest'),
        prime: () => {
            const plant = plants.find(inFlower);
            if (!plant) return;
            plant.age = 3000 + strainDatabase[plant.strain].flowering * 3;
            plant.stage = 'harvest';
            plant.yield = max(1, plant.calculateYield());
        },
        lines: () => [['My runt’s done: copper hairs, and her card says Ready. That’s the only time to cut. Pick her and press Harvest.', 'excited']],
        otherwise: 'Nothing’s ripe yet. Wait for copper hairs and “Ready” on the card, then press Harvest. Not before.' },
    { id: 'place', lines: () => ['Indoors, the lights and the water are your job. Better lamps, a tank, then a drip line. Steady care makes top grade, and healthy parents for crossing.',
        'Outdoors the light is free and the sky makes decisions without consulting you. Rain, frost, more bugs, and a goat with no respect for property.',
        'Genetics Lab’s in the Pause menu. Cross the right two ripe plants, in the right conditions, and you get something new. Pest spray works the same in both places.'] },
    { id: 'store', does: 'store', aim: () => ['shop'],
        lines: () => [player.harvestedWeed.length ? 'Now you’ve got something to sell, so the Store matters. Press Store.' : 'Supplies, seeds and equipment all come from the Store. Press Store and have a look.'] },
    { id: 'sell', does: 'sale', can: () => player.harvestedWeed.length > 0,
        aim: () => gameState !== 'shop' ? ['shop'] : storeTab !== 'sell' ? ['tab-sell'] : ['sale-commit', ...buttons.filter(b => /^sell-/.test(b.id)).map(b => b.id)],
        inStore: () => ['Supplies, seeds and upgrades are along the top. Market is where we get paid. Open it and sell that harvest.'],
        lines: () => ['You’ve still got a harvest to sell. Press Store, open Market, and sell it.'],
        otherwise: 'Nothing to sell just now. When there is, it goes through the Market tab in the Store.' },
    { id: 'plant', does: 'plant', can: () => plants.length < trayCount() && player.inventory.seeds.length > 0, aim: () => ['plant', 'escape'], // Out of the Store first
        inStore: () => ['That’s how we get paid. Now press Back. There’s an empty tray out there doing nothing.'],
        lines: () => ['An empty tray is a chair nobody’s sitting in. Press Plant and choose a seed.'],
        otherwise: 'When a tray is free and you’ve got a seed, press Plant. An empty tray earns nothing.' },
    { id: 'bye', lines: () => ['That’s the tour. Nobody’s grading your handwriting. I’ll holler when something’s worth hollering about, and you can hear this again from Story in the Pause menu.'] }
];
const tourAt = id => TOUR.findIndex(step => step.id === id);
const tourStep = () => TOUR[tourAt(player.story.step)] || null;
const tourWaits = step => !!step.does && (!step.can || step.can());

function startTour(replay) {
    Object.assign(player.story, { step: TOUR[0].id, replay });
    storyLine = storyPart = 0;
    storyTalk = null;
}

// The first tour has a plant of Earl's in the second tray, held in flower until its step comes
function setUpTour() {
    const young = plants[0];
    Object.assign(young, { gender: 'female', water: 45, nutrients: { nitrogen: 50, phosphorus: 50, potassium: 50 } });
    const strain = STARTER_STRAINS.find(name => name !== young.strain);
    const runt = new Plant(strain, growLocation, width / 2, height / 2);
    Object.assign(runt, { gender: 'female', height: 36, width: 14.4, water: 75, nutrients: { nitrogen: 70, phosphorus: 50, potassium: 60 } });
    runt.age = 3000 + strainDatabase[strain].flowering * 2 + 1;
    runt.stage = stageAt(strain, runt.age);
    runt.regrowBuds();
    while (runt.buds.length < 2) runt.buds.push({ x: random(-8, 8), y: random(-35, -10), size: 7, crystals: [], density: strainDatabase[strain].budDensity });
    runt.buds.length = 2; // A runt: worth a little, not a head start
    plants.push(runt);
    startTour(false);
}

const tourHolds = plant => player.story.step !== null && !player.story.replay && plant.stage === 'flowering' && tourAt(player.story.step) < tourAt('ripe');

function nextTourStep() {
    const { story } = player;
    const next = TOUR[tourAt(story.step) + 1];
    storyLine = storyPart = 0;
    if (!next) return endTour(true);
    story.step = next.id;
    if (next.prime && !story.replay) next.prime();
    checkpoint(); // With what was arranged for the step, so a reload comes back to the same place
}

function endTour(finished) {
    Object.assign(player.story, { step: null, replay: false, last: today() });
    storyLine = storyPart = 0;
    if (finished) reachMilestone('tour');
    checkpoint();
}

function requestSkipTour() {
    openModal({
        title: 'Skip the tour?', text: 'Your plants and everything you have stay as they are. Story in the Pause menu plays the tour again.',
        cancel: '[back] Keep going', confirm: '[next] Skip tour', run: () => endTour(false), focusAfter: 'escape'
    });
}

// Something the player did has succeeded
function storyDid(what) {
    const { milestones } = player.story;
    for (let { id } of STORY_MILESTONES) if (id === what && milestones[id] === undefined) milestones[id] = today();
    if (what === 'store' && !talked('store')) player.story.seen.push('store');
    const step = tourStep();
    if (step && step.does === what) nextTourStep();
}

function reachMilestone(id) {
    if (player.story.milestones[id] === undefined) player.story.milestones[id] = today();
}

// --- One-time talks ---
// The first that holds is next, with a rest of TALK_REST days between them. ask: he wants an answer.
// where: a screen it belongs to, other than the field. It can be left unheard: see leaveTalk(). aim: as for the tour. plain: no answer to it
// counts as telling Earl he was wrong. reach: the milestone that hearing it is. then: what else comes of
// it, once. now: does not wait for the rest. label: for the button that plays a scene again. own: a scene
// that answers something the player has just done, so it waits neither for the one before it nor for still hands.
// cue: a scene's id for its score, which never changes. See sceneCue().
const TALK_REST = 2;
const SCENE_REST = DAY_TICKS; // Ticks of play between two scenes that come to the field by themselves
const lately = (kind, who) => player.journal.log.some(event => event.kind === kind && event.who === who && today() - event.day <= 2);
const gear = (id, money, place = null) => {
    const item = UPGRADES.find(other => other.id === id);
    return !item.owned(player.inventory) && !upgradeBefore(item) && player.money >= max(money, item.cost) && (!place || place === growLocation);
};
const reached = id => player.story.milestones[id] !== undefined;
// A buyer says hello in the Market once they have been met, see meetBuyers(). One at most for each
// visit to the Store, so that selling stays quick. after: a scene that has to have introduced them.
let helloDue = false;
const hello = (id, by, lines, after = null) => ({ id, where: 'shop', lines: lines.map(line => spoken(line, by)),
    when: () => atMarket() && plugOf(by).met !== null && (!after || talked(after)) });
// What is said over a job once it is taken, and when its buyer turns loyal
const jobTalk = (who, lines) => ({ id: 'job-' + who, where: 'shop', lines: lines.map(line => spoken(line, who)),
    when: () => storeTab === 'plugs' && (!!plugOf(who).job || plugOf(who).done !== null) });
const stat = key => player.achievements ? player.achievements.stats[key] : 0;
const atMarket = () => helloDue && storeTab === 'sell' && !saleDraft;
const daysSinceClue = id => player.story.clues[id] === undefined ? -1 : today() - (player.story.clues[id] ?? 0);
const STORY_TALKS = [
    // The campaign's scenes. cards: see CUTSCENES. clue: what it turns up. The first two open a Story
    // game, see openingScene(); the others wait for their moment like any talk.
    { id: 'prologue', cue: 'score-prologue', when: () => false, cards: SCENES.prologue },
    { id: 'hired', cue: 'score-first-shift', when: () => false, cards: SCENES.hired },
    { id: 'carton', cue: 'score-clue-carton', where: 'shop', when: atMarket, clue: 'carton', cards: SCENES.carton,
        ask: ['It’s a box, Earl', 'Let’s ask Marty'], push: SCENES.cartonPush, agree: SCENES.cartonAgree },
    { id: 'nina', cue: 'score-clue-nina', where: 'shop', when: () => atMarket() && stat('sales') > 1 && daysSinceClue('carton') > 0, clue: 'nina', cards: SCENES.nina },
    { id: 'trent', cue: 'score-clue-trent', where: 'shop', when: () => atMarket() && stat('sales') > 2 && daysSinceClue('nina') > 0, clue: 'trent', cards: SCENES.trent },

    { id: 'meteor-night', cue: 'score-meteor-night', label: 'The night', now: true, when: () => sunnyAsked() && player.meteor.landed === null && skyPhase() === 'night', cards: SCENES.meteorNight, then: () => landMeteor(true) },
    { id: 'meteor-sprout', cue: 'score-meteor-sprout', label: 'The sprout', now: true, own: true, when: () => player.meteor.claimed !== null, cards: SCENES.meteorSprout },
    { id: 'invite', when: () => player.plugs.invite !== null, lines: ['Envelope came. No stamp, no name, and the cat was sitting on it like she’d signed for it. It’s with The Plugs, in the Market.', ['Six people who can’t agree on a light fixture agree on you. Somebody noticed.', 'excited']] },
    { id: 'gray', cue: 'score-mrs-gray', label: 'Mrs. Gray', when: () => player.plugs.invite !== null && today() > player.plugs.invite && talked('invite') && talked('rival-won'), clue: 'dossier', cards: SCENES.gray, then: () => { player.plugs.gray.met = today(); } },
    { id: 'epilogue', cue: 'score-epilogue', label: 'Epilogue', now: true, own: true, reach: 'finale', when: () => player.plugs.gray.done !== null, cards: SCENES.epilogue },

    { id: 'goat', when: () => lately('animal'), lines: [['That goat ate your plant and then had a look at my hat. I’m only telling you so you’ll know it ain’t personal.', 'angry']] },
    { id: 'deer', when: () => lately('animal', 'deer'), lines: [['That deer stood there chewing while I hollered. I’ll give her this. She knows good product.', 'angry']] },
    { id: 'meteor', when: () => meteorWaits(), aim: () => [growLocation === 'outdoor' ? 'meteor' : 'escape'], lines: () => growLocation === 'indoor' ? ['It’s still glowing out past the fence. Open the Field Journal, in the Pause menu, and press Investigate. I’ll mind the barn.'] : ['It’s still glowing out there. Go look past the fence. If it hisses, come get me. If it asks for cash, tell it we’re closed.'] },
    { id: 'meteor-haze', when: () => player.meteor.claimed !== null, lines: [['Meteor Haze. All right. That name’s earned.', 'excited']] },
    { id: 'haze-grown', when: () => player.harvestedWeed.some(({ strain }) => strain === METEOR.strain), lines: [
        says('hand', 'I still say it was a satellite. But I kept a tally, Earl. She was ripe in half the time of anything else we grow, and the cold barely touches her.', 'bored'), ['Satellites don’t do that.', 'excited']] },
    { id: 'haze-buyers', where: 'shop', when: () => atMarket() && plugOf('sunny').met !== null && player.harvestedWeed.some(({ strain }) => strain === METEOR.strain), lines: () => [
        says('sunny', 'It fell out of the sky? I believe you, Earl.', 'excited'), ['That’s what worries me.', 'bored'],
        ...(plugOf('nina').met !== null && talked('nina') ? [says('nina', 'I don’t believe a word of it. But my lab ran it twice, because they didn’t believe the potency either.', 'reluctant')] : []),
        ...(plugOf('marty').met !== null ? [says('marty', 'Sky, truck, I don’t care what it fell off. I can see the buds from here.', 'excited')] : [])] },
    { id: 'theft', when: () => lately('theft'), lines: [['Took the plant and left a seed. That’s either a thief with manners or one in a hurry.', 'angry'], ['I already had three neighbours tried and sentenced before breakfast. Cat talked me down.', 'bored']] },
    { id: 'raid', when: () => lately('raid'), lines: [['Well. Sit a minute. Sirens still put my back against a wall before I know I’ve stood up.', 'bored'], ['It passes. It always passes. Then you plant again, because the trays don’t care what kind of day you had.', 'bored']] },
    { id: 'ladybug', when: () => anyPlant(isGuarded), lines: ['Leave that little red one alone. She’s the only help around here that works for lunch.'] },

    { id: 'store', when: () => player.harvestedWeed.length > 0, aim: () => ['shop'], lines: ['You’ve got something to sell, so now the Store matters. Market is the last tab. Supplies, seeds and equipment are the others.'] },
    { id: 'gear-lights', when: () => stat('harvests') > 0 && gear('lights', 300, 'indoor'), aim: () => ['shop'],
        lines: [['You can afford better lamps now. Everything in the barn grows faster under ’em. Buy ’em if you’ve still got cash to feed what’s under there.', 'excited']] },
    { id: 'gear-cover', when: () => weather.current === 'frost' && gear('cover', 200, 'outdoor'), aim: () => ['shop'],
        lines: ['Cold’s in. The Store has a frost cover. Halves the damage, and she still earns her FROST+.'] },
    { id: 'gear-reservoir', when: () => gear('reservoir', 1500, 'indoor'), aim: () => ['shop'],
        lines: ['You can afford the water tank. A tank buys you time. Water still has to come from somewhere, so keep it filled. Ask me how I know.'] },
    { id: 'gear-drip', when: () => gear('drip', 6000, 'indoor'), aim: () => ['shop'],
        lines: ['With the tank in, you can hang a drip line. It waters and feeds the whole barn. Takes your job, really. You’ll find another one. Trim something.'] },
    { id: 'gear-tray', when: () => gear('tray', 15000), aim: () => ['shop'],
        lines: [['Store’s got a fifth tray, and you’ve got the money. One more plant every round, indoors or out. Pays for itself slow, like most good things.', 'excited']] },

    { id: 'lab', where: 'hybridization', when: () => true, lines: ['Check both parents and the conditions before you cross. Both have to be ripe. Once you commit, those trays are empty.', ['Healthy parents, better seed. I know how that sounds, coming from me.', 'bored']] },
    { id: 'trim', where: 'trim', when: () => true, lines: () => [`Close work now. ${{ mouse: 'Drag a ring round the marked stem', keys: 'Press Snip' }[pointerKind] || 'Swipe across each marked stem'}, and the nug drops in the tray. If you just want it done, use Quick Harvest. Weighs the same either way.`] },
    { id: 'crop', when: () => stat('harvests') > 1, lines: [['That one was all you. I only stood near it, which some days is most of what I do.', 'excited']] },
    { id: 'hybrid', when: () => stat('hybrids') > 0, lines: [['You made a new one. Forty years at this and I still get a little stupid about that part.', 'excited']] },
    { id: 'frost', when: () => stat('frostHarvests') > 0, lines: [['FROST+. She took the cold and came out better for it. Doesn’t work on everybody. Nice when it does.', 'excited']] },

    { id: 'buyer', when: () => stat('sales') > 1, ask: ['He paid us, Earl', 'I’ll watch him'],
        lines: ['That buyer wore a clean shirt to a barn.', ['Nobody does that unless he’s counting something. I say we cut him off.', 'angry']],
        push: ['He did. Cash, on the day, for the weight on the ticket.', ['I spent a long time in a camp, waiting for men in clean shirts to keep their word. That’s mine to carry. It ain’t his fault he owns an iron.', 'bored']],
        agree: [['Good. Only I’ve been watching him a week, and all he’s done is pay on time and ask after the cat.', 'bored']] },

    // Third Wave, a fictional crew. They undercut, and they never touch the farm or what anything pays.
    { id: 'rival', cue: 'score-warehouse', when: () => ['carton', 'nina', 'trent'].every(talked), clue: 'warehouse', cards: SCENES.rival,
        ask: ['It’s one man, Earl', 'You blamed Mrs. Lin'], push: SCENES.rivalPush, agree: SCENES.rivalAgree },
    { id: 'rival-quality', when: () => talked('rival') && reached('quality'),
        lines: [says('boxes', 'Somebody brought one back, boss. Said it tasted like a warehouse.', 'shifty'), says('qiao', 'It is a warehouse.', 'bored'), 'You can’t buy care by the pallet. Folks notice.'] },
    { id: 'rival-order', when: () => talked('rival') && reached('reliable'),
        lines: [says('qiao', 'They paid that much for yours?', 'angry'), ['Sure did. Folks remember who delivers what they promised.', 'excited']] },
    { id: 'rival-rare', when: () => talked('rival') && reached('rare'),
        lines: [says('qiao', 'What is this one called? It isn’t on my list.', 'calculating'), 'That’s what folks like about it.'] },
    { id: 'rival-wild', when: () => talked('rival') && (talked('goat') || talked('deer')),
        lines: [['I had it worked out that Qiao was sending the animals. Then I watched one try to eat a wheelbarrow. Nobody’s in charge of that.', 'bored']] },
    { id: 'rival-won', cue: 'score-comeback', reach: 'market', when: () => ['rival-quality', 'rival-order', 'rival-rare'].every(talked), cards: SCENES.won },
    { id: 'kid', plain: true, when: () => stat('sales') > 4, ask: ['I’ll come and see', 'Send him home, Earl'],
        lines: ['There’s a kid at the gate in his granddad’s coat. Says he’s forty-one and here to buy.'],
        push: [says('kid', 'Good day, fellow adult. I have a mortgage.', 'excited'), ['Got any ID on you?', 'bored'], says('kid', 'It’s in my other moustache.', 'caught'),
            ['Come back when you’re twenty-one. We sell here. We don’t do birthdays by negotiation.', 'bored']],
        agree: ['Done. Twenty-one or older, every time, no exceptions. He asked if the cat was hiring.'] },
    ...PLUGS.map(({ id, loyal }) => ({ id: 'loyal-' + id, where: 'shop', lines: [says(id, loyal, 'excited')], when: () => plugOf(id).loyal !== null && !saleDraft })),
    hello('meet-grade', 'darnell', [['I need the grade on the order. My people ask questions. Especially the ones who still owe me money.', 'skeptical'],
        ['Now, your price. I had a different number in mind. It’s like yours, but smaller.', 'excited'], says('earl', 'I had a gate in mind. It’s like an open one, but shut.', 'angry')]),
    hello('meet-strain', 'sunny', [['I’ve driven forty minutes for weirder things. Usually there was a field and a guy selling crystals. Today I just need the strain on the ticket.', 'stoned']]),
    hello('meet-frost', 'june', ['I buy for the whole Thursday card table, honey. Fourteen of us, and about nine good knees.', ['So I buy big. FROST+ when you have it. I drove here in January. That doesn’t mean I’m easily impressed by cold hands.', 'unimpressed']]),
    hello('meet-marty', 'marty', ['I run a smoke shop. My customers count change. I need stock they can afford, and this time I need it to not be stems.',
        ['Nina’s got a chandelier in her dispensary. For weed. I’ve got a bell on the door and it works fine.', 'angry']]),
    hello('meet-nina', 'nina', ['Nina Pike. I own the licensed dispensary on Depot Street. My lab tests everything, so bring me indoor, with a number on it.',
        ['Did Marty mention the chandelier? It’s a light fixture. He’d know that if he ever changed a bulb.', 'angry']], 'nina'),
    hello('meet-trent', 'trent', [['Trent. Twenty-two, senior year, second one. Campus demand is up and to the right. All twenty-one and over. I check. There’s a spreadsheet.', 'excited'],
        says('earl', 'Is he selling me something?', 'bored'), says('hand', 'He’s buying, Earl.', 'bored'), 'I like to think we’re all shareholders.'], 'trent'),
    jobTalk('darnell', ['Ten grams, as a sample. Five under your price, since we’re friends.', says('hand', 'We met last week.', 'bored'), ['And look how far we’ve come. If it’s right, I’ll take eighty more at a real price.', 'excited']]),
    jobTalk('sunny', [['Three strains. I like a plate with some colors on it. Say, Earl, you ever get mushrooms out here?', 'excited'],
        says('earl', 'I’ve got a cow pasture. Everything I ever found in it, I scraped off my boot.', 'bored'), ['You never tried them, though?', 'stoned'],
        says('earl', 'Once. Nineteen seventy-six. The walls came in, and I knew how many steps across they were. I could hear the lock.', 'bored'),
        says('hand', 'Earl. This is the barn. That’s the cat. Look, the door’s open.'), says('earl', '...So it is. And there she is. Thank you.'),
        ['Sorry, man. Just the weed, then.', 'bored'], says('earl', 'Just the weed, Sunny. It comes with a label.')]),
    jobTalk('june', ['Three hundred grams, for the circle. Delores has the one hip, Walt has the other, and the bridge final runs all weekend.',
        says('earl', 'That’s more than the whole county buys at Christmas.', 'excited'), ['The county doesn’t have Walt.', 'unimpressed']]),
    jobTalk('marty', [['A hundred and twenty grams, nothing fancy. Nina sells one gram in a box with a magnet in it. You know what mine comes in? A bag. It closes.', 'bored']]),
    jobTalk('nina', [['My usual supplier is short, and I have eighty grams of empty shelf. Indoor, ninety percent, and I do check.', 'reluctant'], ['Marty checks his by holding it up to the window. You should see the window.', 'bored']]),
    jobTalk('trent', [['Okay, headline number: one hundred grams. One strain, consistent quality, ten days. Guidance is firm.', 'excited'], says('earl', 'What happens if it’s late?'), ['We’d have to restate the semester.', 'confused']]),

    { id: 'gray-order', when: () => talked('gray') && plugOf('gray').done === null, aim: () => ['shop'], lines: () => [`Her order’s in the Market, with The Plugs. ${GRAY.job.size} grams at ${GRAY.job.quality}% or better. I’ve done harder things for worse company.`] },

    { id: 'cat', when: () => growLocation === 'indoor' && today() >= 14, lines: ['Cat’s on the payroll. Mice, mostly. She’s behind on her paperwork.'] },
    { id: 'rain', when: () => growLocation === 'outdoor' && weather.current === 'rainy' && today() >= 12, lines: [['Rain on a tin roof. I used to count the drops, back when counting was the only thing I had that was mine.', 'bored'], 'Now I just listen. Plants like it too.'] },
    { id: 'stranger', when: () => today() >= 20 && talked('buyer'), ask: ['Did you ask them?', 'Lock the gate'],
        lines: [['There’s been a truck by the fence two mornings running. Somebody with binoculars. I wrote down the plate and I moved the tractor to block the lane.', 'angry']],
        push: [['...No.', 'bored'], 'All right, I asked. She counts sandhill cranes for the state. She gave me a sticker. I’m going to go move the tractor.'],
        agree: [['Locked it. She waved at me through it. She’s counting cranes, for the state. I’ve felt taller.', 'bored']] },
    { id: 'door', when: () => today() >= 26, lines: ['You’ll notice I leave the barn door open of an evening. Fifty-some years home, and I still like a door I can open from the inside.'] },
    { id: 'dale', when: () => today() >= 32 && talked('stranger'), ask: ['Got any proof?', 'Sounds like Dale'],
        lines: [['My good post digger’s gone. It was Dale up the road. It’s been Dale since 1984.', 'angry']],
        push: [['Proof. Huh.', 'bored'], 'It was behind the freezer. Dale came over and helped me look. Brought a pie. I’d been saving up that grudge for forty years, and it was a pretty good pie.'],
        agree: ['That’s what I told him. Then he found it behind my freezer. He’d brought a pie. You could’ve stopped me, you know. I’d rather be told.'] },
    { id: 'trust', reach: 'trust', when: () => today() >= 40 && talked('dale'), lines: () => player.story.milestones.challenge !== undefined
        ? [['Fella in the next cell used to tap on the wall. We had a whole alphabet. Some nights he’d tap that I was making up ghosts again. He was generally right.', 'bored'],
            'You do that for me. You say “Earl, got any proof?” and I hate it, and then I sleep. Don’t quit.']
        : [['Fella in the next cell used to tap on the wall. We had a whole alphabet. Some nights he’d tap that I was making up ghosts again. He was generally right.', 'bored'],
            ['I’ve been wrong about everybody this year. Next time, tap on the wall, would you? I can take it.', 'bored']] }
];
const talked = id => player.story.seen.includes(id);
// He has, once his job is taken
const sunnyAsked = () => talked('job-sunny') || !!plugOf('sunny').job || plugOf('sunny').done !== null;

// A talk or a scene counts once, however it ended and however often it is seen after that
function finishTalk(talk) {
    if (!talked(talk.id)) {
        player.story.seen.push(talk.id);
        if (talk.clue) player.story.clues[talk.clue] = today();
        if (talk.reach) reachMilestone(talk.reach);
        if (talk.then) talk.then();
    }
    player.story.last = today();
    storyTalk = null;
    storyLine = storyPart = 0;
    checkpoint();
}

const linesOf = entry => typeof entry.lines === 'function' ? entry.lines() : entry.lines;
const nextTalk = (resting = false) => STORY_TALKS.find(talk => !talked(talk.id) && (talk.now || !resting) && (talk.where || 'growing') === gameState &&
    (!talk.cards || talk.where || talk.own || sceneRested()) && talk.when());
const sceneRested = () => !lastScene || lastScene.run !== runId || gameTime - lastScene.at >= SCENE_REST;

// --- Cutscenes ---
// The player for SCENES: one screen, which holds the game still behind it. Going through a scene and
// skipping it end the same way, in finishTalk(). A replay changes nothing at all.
// Bars close over the screen it opens on, and the picture comes up between them. At the end everything is
// settled at once and the game is back; the bars opening again are only drawn over it.
const SCENE_BARS_MS = 260; // For the bars to close, or to open
const SCENE_RISE_MS = 240; // For the first picture to come up after that
const SCENE_FALL_MS = 160; // For the last one to go
const SCENE_TURN_MS = 240; // From one picture to another
const SCENE_QUIET_MS = 700; // In the field a scene waits for hands to be still this long
const PICTURE_MIN = 0.7; // At least this much of a picture's height is on show, however wide the window
// Where a wide window cuts a picture: 0 keeps its top, 1 its bottom. By picture and cell
const PICTURE_FOCUS = { 'prologue,1': 0.05, 'prologue,3': 0.1, 'carton,0': 0.55, 'carton,1': 0.3, 'reveal,0': 0.7, 'reveal,2': 0.4, 'reveal,3': 0.5,
    'epilogue,0': 0.75, 'epilogue,1': 0.3, 'epilogue,2': 0.45, 'epilogue,3': 0.3, 'evidence,2': 0.1, 'meteor,0': 0.3, 'meteor,1': 0.1, 'meteor,2': 0.4, 'meteor,3': 0.35 };
const sceneArt = {}; // By name: { img, columns, rows }, once loaded
const storyIcons = {};
let storyMenuArt = null;
// { talk, replay, cue, cards, at, asking, back: the screen it was opened over, focus: what the keyboard was on there,
// openedAt, dark: it starts with the bars closed, shownAt, before: the card it faded from,
// beat: how many of the card's beats have been, rushed: Next was pressed before its words were up,
// page: of its words, pageAt: when that was turned, exhibit: which of its evidence is on show, or null, seen: those that have been }
let scene = null;
let sceneExit = null; // { scene, at } while the bars open again over the game
let lastScene = null; // { run, at: gameTime } of the last one that was not a replay
let lastInputAt = -Infinity;

// The score a scene asks for, or null. A branch belongs to the scene it was chosen in, and a replay sounds the same.
const sceneCue = () => scene ? scene.cue : null;

// What a Story game begins with, until both have been seen
function openingScene() {
    const { story } = player;
    if (story.mode !== 'story' || story.replay || gameState !== 'growing') return null;
    return STORY_TALKS.find(({ id }) => ['prologue', 'hired'].includes(id) && !talked(id));
}

// Milliseconds since the card's words were due. Below zero its picture still has the room to itself.
const wordsSince = shown => millis() - shown.shownAt - (shown.rushed ? 0 : shownCard(shown).hold || 0);

// Nothing has to be looked at: Next goes on, and Skip ends the scene, whatever has been
function lookAt(exhibit) {
    if (exhibit === scene.exhibit) return;
    playButtonSFX('tab');
    Object.assign(scene, freshCard(), { exhibit, seen: [...new Set([...scene.seen, exhibit])] });
}

// Nobody is in the middle of something: a scene may take the field over
const handsStill = () => performance.now() - lastInputAt > SCENE_QUIET_MS && !earlyPress && fadeLeft <= 0;

function openScene(talk, replay = false) {
    const dark = !!sceneExit || (!replay && talk === openingScene()); // One scene after another, or a game's first picture
    delete musicSpot[talk.cue]; // Its score begins again
    scene = { talk, replay, cue: talk.cue, cards: talk.cards, at: 0, asking: !!talk.ask, back: gameState, focus: focusState === gameState ? focusId : null,
        openedAt: millis(), dark, shownAt: millis() + (dark ? 0 : SCENE_BARS_MS), before: null, beat: 0, rushed: false, page: 0, pageAt: 0, exhibit: null, seen: [] };
    sceneExit = null;
    gameState = 'scene';
    focusId = 'scene-next';
    focusState = gameState;
    notificationBounds = []; // A message that was on show cannot be pressed through the scene
    guardRepeats({ all: true }, REPEAT_LIMIT_MS); // It opens by itself, so a press may already be on its way
}

// What is on show: the card, or the piece of its evidence that is being looked at
const shownCard = ({ cards, at, exhibit }) => exhibit === null ? cards[at] : cards[at].inspect[exhibit];
const freshCard = () => ({ before: shownCard(scene), shownAt: millis(), beat: 0, rushed: false, page: 0, pageAt: 0 });

function turnCard(cards = scene.cards, at = scene.at + 1) {
    Object.assign(scene, freshCard(), { cards, at, exhibit: null, seen: [] });
    const long = scenePages(cards[at], sceneLayout(scene.asking && at === cards.length - 1).words).pages.length > 1;
    focusId = scene.asking && at === cards.length - 1 && !long ? 'scene-push' : 'scene-next';
    focusState = gameState;
}

function answerScene(pushed) {
    const { talk, replay } = scene;
    playButtonSFX();
    if (!replay) {
        player.story.choices[talk.id] = pushed ? 'push' : 'agree';
        if (pushed) reachMilestone('challenge');
    }
    scene.asking = false;
    turnCard(pushed ? talk.push : talk.agree, 0);
}

function closeScene() {
    const { talk, replay, back, focus } = scene;
    sceneExit = reducedMotion.matches ? null : { scene, at: millis() };
    scene = null;
    gameState = back;
    focusId = replay ? 'scene-' + talk.id : focus;
    focusState = gameState;
    if (!replay) {
        lastScene = { run: runId, at: gameTime };
        finishTalk(talk);
    }
    guardRepeats({ all: true });
}

// A card's picture, filling box. What does not fit is cut away, see PICTURE_FOCUS
// since: milliseconds it has been on show, for one with a streak: the meteor crosses its sky, once
// stand: whoever speaks is in front of it. frame: [x, y, w, h], the part of the cell to show. whole: none of it may be cut away, as with something to read
function drawScenePicture({ art, by, mood, streak, frame = [0, 0, 1, 1], whole, stand }, box, since = null, corner = min(10, box.w * 0.04)) {
    const from = art && sceneArt[art[0]];
    const ctx = drawingContext;
    if (whole) {
        const w = min(box.w, box.h * 16 / 9), h = w * 9 / 16;
        box = { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
    }
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(box.x, box.y, box.w, box.h, corner);
    ctx.clip();
    if (from) {
        const cellW = from.img.naturalWidth / from.columns, cellH = from.img.naturalHeight / from.rows;
        const w = cellW * frame[2], h = cellH * frame[3];
        const edge = 3; // Clear of the lines between cells
        const s = max(box.w / (w - edge * 2), box.h / (h - edge * 2));
        const wide = box.w / s, tall = box.h / s;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(from.img, (art[1] % from.columns + frame[0]) * cellW + (w - wide) / 2,
            (floor(art[1] / from.columns) + frame[1]) * cellH + edge + (h - edge * 2 - tall) * (frame[3] < 1 ? 0.5 : PICTURE_FOCUS[art.join()] ?? 0.15),
            wide, tall, box.x, box.y, box.w, box.h);
        const size = min(box.h * 1.05, box.w * 0.52); // Cut off by the lower edge, not standing on it
        if (stand) drawPerson(by, { x: box.x, y: box.y + box.h - size * 0.94, w: size, h: size }, false, mood, since === null ? null : 'picture');
        if (streak && since !== null && meteorArt) {
            const along = reducedMotion.matches ? 0.5 : max(0, since) / 2200;
            const long = box.w * 0.3, s = long / 512;
            if (along < 1) {
                ctx.globalAlpha *= constrain((1 - along) * 5, 0, 1); // Gone behind the trees
                ctx.translate(box.x + box.w * lerp(1.15, 0.56, along), box.y + box.h * lerp(-0.1, 0.38, along));
                ctx.scale(-1, 1);
                ctx.rotate(atan2(0.48 * box.h, 0.59 * box.w) - 0.74); // The picture falls at this slope
                ctx.drawImage(meteorArt, -395 * s, -375 * s, long, long);
            }
        }
    } else {
        ctx.fillStyle = rgbCss(UI.raised, 1);
        ctx.fillRect(box.x, box.y, box.w, box.h);
        if (by) drawPerson(by, { x: box.x, y: box.y + box.h * 0.06, w: box.w, h: box.h * 0.94 }, false, mood, since === null ? null : 'picture');
        else drawMenuIcon('plant', box.x + box.w / 2, box.y + box.h / 2, box.h * 0.4, UI.soft);
    }
    ctx.restore();
}

// Where a scene's parts go. Nothing in it depends on the card, so the picture and the name keep their places.
// Upright, the words are under the picture. Otherwise it has the whole width, and the lower bar holds them.
function sceneLayout(choosing = false) {
    const m = metrics();
    const f = footerArea();
    if (m.portrait) {
        const room = f.y - m.gap - m.pad;
        const w = min(width, room * 0.52 * 16 / 9), h = w * 9 / 16;
        const textW = min(width - m.pad * 2, 620 * m.k), textH = min(room - h - m.gap * 2 - 6 * m.k, 136 * m.k);
        const pic = { x: (width - w) / 2, y: m.pad + (room - h - m.gap * 2 - textH) / 2, w, h };
        const skipW = f.w * (choosing ? 0.2 : 0.3);
        return { pic, words: { x: (width - textW) / 2, y: pic.y + h + m.gap * 2, w: textW, h: textH }, skip: { x: f.x, y: f.y, w: skipW, h: f.h },
            go: choosing ? { x: f.x + skipW + m.gap, y: f.y, w: f.w - skipW - m.gap, h: f.h } : { x: f.x + f.w * 0.54, y: f.y, w: f.w * 0.46, h: f.h },
            count: { x: f.x + f.w * 0.42, y: f.y + f.h / 2, w: f.w * 0.18 } };
    }
    const wordsH = constrain(height * 0.2, 74, 86 * m.k);
    const under = height - wordsH - m.pad * 1.5;
    const room = under - m.pad;
    const w = min(width, room * 16 / 9 / PICTURE_MIN), h = min(room, w * 9 / 16);
    const pic = { x: (width - w) / 2, y: m.pad + (room - h) / 2, w, h };
    const row = min(width - m.pad * 3, 1000 * m.k), x = (width - row) / 2;
    const goW = choosing ? min(row * 0.45, 400 * m.k) : 112 * m.k;
    const go = { x: x + row - goW, y: height - m.pad - m.btn, w: goW, h: m.btn };
    const skipW = 84 * m.k;
    return { pic, words: { x, y: height - m.pad * 0.75 - wordsH, w: row - goW - m.pad * 2, h: wordsH }, go,
        skip: { x: width - m.pad - skipW, y: pic.y + m.pad, w: skipW, h: m.btn },
        count: { x: go.x + go.w / 2, y: (height - m.pad * 0.75 - wordsH + go.y) / 2, w: goW } };
}

// The two bars, shut from 0 to 1, and as much dark over what is between them
function drawSceneBars(shut, { pic } = sceneLayout()) {
    noStroke();
    fill(...UI.bg, 255 * shut);
    rect(0, 0, width, height);
    const low = (height - pic.y - pic.h) * shut;
    if (pic.y * shut > 0) drawPlank(0, pic.y * shut, 'walnut');
    if (low > 0) drawPlank(height - low, low, 'walnut');
}

// The picture, who speaks and what is said. seen: 0 to 1, how far it has come up, or gone
function drawSceneCard(shown, seen = 1) {
    const { cards, at, before, shownAt, asking } = shown;
    const m = metrics();
    const now = shownCard(shown);
    const { pic, words, count } = sceneLayout(asking && at === cards.length - 1);
    const since = millis() - shownAt;
    const fresh = before && !reducedMotion.matches ? constrain(since / SCENE_TURN_MS, 0, 1) : 1;
    const look = c => [c.art ? c.art.join() : c.by, c.frame, c.stand].join();
    const area = c => c.whole ? exhibitArea(pic) : pic; // Above the row of evidence
    if (before && fresh < 1 && look(before) !== look(now)) {
        drawingContext.globalAlpha = seen * (area(before) === pic && area(now) === pic ? 1 : 1 - fresh);
        drawScenePicture(before, area(before), null, 0);
        drawingContext.globalAlpha = seen * fresh;
    } else drawingContext.globalAlpha = seen;
    drawScenePicture(now, area(now), since, 0);

    // The panel stays while the cards turn, and waits with the words for a picture that is held
    const held = now.hold ? reducedMotion.matches ? Number(wordsSince(shown) >= 0) : constrain(wordsSince(shown) / SCENE_TURN_MS, 0, 1) : 1;
    const { pages, room, face } = scenePages(now, words);
    const page = min(shown.page, pages.length - 1);
    const turned = shown.pageAt && !reducedMotion.matches ? constrain((millis() - shown.pageAt) / SCENE_TURN_MS, 0, 1) : 1;
    drawingContext.globalAlpha = seen * held;
    drawSpeechPanel(words);
    if (now.by) {
        drawingContext.globalAlpha = held * (before && before.by === now.by ? seen : seen * fresh); // Only the expression changes
        drawPerson(now.by, face, true, now.mood, 'card');
        drawSpeakerTag(CAST[now.by].title, room.x - 2 * m.k, words.y, room.w, 12.5 * m.k);
    }
    drawingContext.globalAlpha = seen * held * fresh * turned;
    drawSpeechWords(pages[page], room, 17 * m.k, SCENE_LEAST * m.k, !now.by);
    if (pages.length > 1) { // One dot for each page
        drawingContext.globalAlpha = seen * held;
        pages.forEach((words_, i) => {
            fill(...(i === page ? SPEECH.ink : SPEECH.edge), i === page ? 255 : 110);
            circle(words.x + words.w - (8 + (pages.length - 1 - i) * 9) * m.k, words.y + words.h - 7 * m.k, 5 * m.k);
        });
    }
    if (!asking || at < cards.length - 1) {
        drawingContext.globalAlpha = seen;
        textFont(UI_FONT);
        textStyle(NORMAL);
        textAlign(CENTER, CENTER);
        fill(...UI.soft);
        fitText(`${at + 1} / ${cards.length}`, count.x, count.y, count.w, 14 * m.k);
    }
    drawingContext.globalAlpha = 1;
}

const SCENE_LEAST = 14; // As SPEECH_LEAST, for the words of a scene
function scenePages({ by, text: said }, words) {
    const { k } = metrics();
    const size = by ? min(58 * k, words.h - 10 * k) : 0;
    const face = { x: words.x + 6 * k, y: words.y + (words.h - size) / 2, w: size, h: size };
    const left = by ? size + 6 * k : 0;
    const room = speechRoom({ ...words, x: words.x + left, w: words.w - left }, !!by);
    return { face, room, pages: speechPages(said, room, SCENE_LEAST * k) };
}

const exhibitRow = pic => ({ x: pic.x + metrics().pad, y: pic.y + pic.h - metrics().btn - metrics().gap, w: pic.w - metrics().pad * 2, h: metrics().btn });
const exhibitArea = pic => ({ ...pic, h: exhibitRow(pic).y - metrics().gap / 2 - pic.y });

// The screen a scene opens over, as it stood. None of it moves or can be pressed
const BEHIND_SCENE = { growing: () => drawGrowingScreen(), shop: () => drawShop(), story: () => drawStoryScreen() };
function drawBehindScene() {
    if (!BEHIND_SCENE[scene.back]) return;
    const ticks = frameTicks;
    gameState = scene.back;
    frameTicks = 0;
    try {
        BEHIND_SCENE[scene.back]();
        for (let btn of buttons) btn.display();
    } finally {
        gameState = 'scene';
        frameTicks = ticks;
    }
}

function drawSceneScreen() {
    push();
    background(...UI.bg);
    buttons = [];
    const { cards, at, asking, replay, talk, dark, openedAt } = scene;
    const last = at === cards.length - 1;
    const { pic, words: panel } = sceneLayout(asking && last);
    const pages = scenePages(shownCard(scene), panel).pages.length;
    scene.page = min(scene.page, pages - 1);
    const read = scene.page === pages - 1, choose = asking && last && read;
    const since = reducedMotion.matches ? Infinity : millis() - openedAt + (dark ? SCENE_BARS_MS : 0);
    const shut = eased(since / SCENE_BARS_MS);
    if (shut < 1) {
        drawBehindScene();
        buttons = [];
        drawSceneBars(shut);
    } else {
        drawSceneBars(1);
        drawSceneCard(scene, constrain((since - SCENE_BARS_MS) / SCENE_RISE_MS, 0, 1));
    }

    const { skip, go } = sceneLayout(asking && last);
    const slide = (1 - shut) * (height - go.y + 4); // The controls come in with the bars
    const quit = () => {
        playButtonSFX('close');
        closeScene();
    };
    const m = metrics();
    buttons.push(new Button(skip.x, skip.y + (m.portrait ? slide : -(1 - shut) * (skip.y + skip.h + 4)), skip.w, skip.h, replay ? 'Close' : 'Skip', quit, 'quiet', 'escape'));
    if (choose) {
        const w = (go.w - m.gap) / 2;
        buttons.push(...matchButtons(talk.ask.map((label, i) => new Button(go.x + i * (w + m.gap), go.y + slide, w, go.h, label, () => answerScene(i === 0), 'primary', i ? 'scene-agree' : 'scene-push'))));
    } else {
        buttons.push(new Button(go.x, go.y + slide, go.w, go.h, last && read ? 'Done' : 'Next', () => {
            if (wordsSince(scene) < 0) { // Too soon to have read it: this brings up the words
                scene.rushed = true;
                return;
            }
            if (last && read) return quit();
            playButtonSFX('tab');
            if (read) return turnCard();
            Object.assign(scene, { page: scene.page + 1, pageAt: millis() });
            if (asking && last && scene.page === pages - 1) focusId = 'scene-push'; // The answers take its place
        }, 'primary', 'scene-next'));
    }
    const { inspect } = cards[at];
    if (inspect) {
        const row = exhibitRow(pic), w = min(190 * m.k, (row.w - m.gap * (inspect.length - 1)) / inspect.length);
        const left = row.x + (row.w - w * inspect.length - m.gap * (inspect.length - 1)) / 2;
        buttons.push(...matchButtons(inspect.map(({ name }, i) => {
            const btn = new Button(left + i * (w + m.gap), row.y + slide, w, row.h, name, () => lookAt(i), 'secondary', 'scene-look-' + i);
            btn.selected = scene.exhibit === i;
            return btn;
        })));
    }
    if (shut < 1) { // Only for show until they are in place
        for (let btn of buttons) btn.display();
        buttons = [];
    }
    pop();
}

const eased = t => {
    t = constrain(t, 0, 1);
    return t * t * (3 - 2 * t);
};

// Over the game that is already back: the last picture goes, and the bars open
function drawSceneExit() {
    if (!sceneExit) return;
    const since = millis() - sceneExit.at;
    if (reducedMotion.matches || since >= SCENE_FALL_MS + SCENE_BARS_MS) {
        sceneExit = null;
        return;
    }
    push();
    drawSceneBars(1 - eased((since - SCENE_FALL_MS) / SCENE_BARS_MS));
    if (since < SCENE_FALL_MS) drawSceneCard({ ...sceneExit.scene, before: null }, 1 - since / SCENE_FALL_MS);
    pop();
}

// Once a frame: see whether Earl has something to say here
function updateStory() {
    const { story } = player;
    leaveTalk();
    if (runId === null || modal || gamePaused || pressed.held || mishapScene || meteorScene || gameState === 'scene') return;
    meetBuyers();
    const first = openingScene();
    if (first) return openScene(first);
    if (sceneExit) return; // Let the last one leave
    const step = tourStep();
    if (step) {
        // Marty waits for the first sale to be made, and no longer than that
        if (gameState === 'shop' && storeTab === 'sell' && !saleDraft && story.mode === 'story' && !story.replay && !talked('carton') && tourAt(step.id) > tourAt('sell')) {
            return openScene(STORY_TALKS.find(({ id }) => id === 'carton'));
        }
        return;
    }
    if (story.mode !== 'story' || storyTalk) return;
    const talk = nextTalk(gameState === 'growing' && today() - story.last < TALK_REST);
    if (gameState === 'shop' && storeTab === 'sell') helloDue = false;
    if (!talk) return;
    if (talk.cards) { // In the Market it comes as the player walks in, before anything is begun. An answer comes at once
        if (talk.where || talk.own || handsStill()) openScene(talk);
    }
    else if (talk.ask) openStoryDialog(talk, () => finishTalk(talk));
    else {
        storyTalk = talk;
        storyLine = storyPart = 0;
        if (talk.where) guardRepeats({ all: true }, REPEAT_LIMIT_MS); // It may move what is under the finger
    }
}

// A talk that belongs to another screen stays behind there. It counts as heard if its end was on show
// long enough to read, and otherwise starts again on the next visit.
function leaveTalk() {
    if (!storyTalk || !storyTalk.where || storyTalk.where === gameState) return;
    if (storyShownAt.key === storyTalk.id + ':end' && millis() - storyShownAt.at > 1500) return finishTalk(storyTalk);
    storyTalk = null;
    storyLine = storyPart = 0;
}

// --- Speech ---
// Everybody is heard the same way, in the field, in a dialog and in a scene: what is said stands on an
// ivory panel, with a wooden tag on its upper edge for who says it. Where they stand beside it, it has a
// short tail towards them. A line that would have to be set too small is turned over in pages.
const SPEECH = { paper: [250, 242, 222], edge: [134, 102, 64], ink: [46, 29, 15], soft: [88, 62, 38] };
const SPEECH_LEAST = 13; // The smallest a line is set in a speech panel, before it is given another page

// tail: { side: 'left' or 'top', at: how far along that side, size } or null
function drawSpeechPanel(r, tail = null) {
    const ctx = drawingContext, corner = min(10, r.h / 3);
    const points = tail && (tail.side === 'left' ? [[r.x + 2, tail.at - tail.size * 0.55], [r.x - tail.size, tail.at], [r.x + 2, tail.at + tail.size * 0.55]]
        : [[tail.at - tail.size * 0.55, r.y + 2], [tail.at, r.y - tail.size], [tail.at + tail.size * 0.55, r.y + 2]]);
    const flag = () => {
        ctx.beginPath();
        points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    };
    push();
    fill(...SPEECH.paper);
    stroke(...SPEECH.edge);
    strokeWeight(1.5);
    strokeJoin(ROUND);
    if (tail) {
        flag();
        ctx.fill();
        ctx.stroke();
    }
    rect(r.x, r.y, r.w, r.h, corner);
    noStroke();
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha = alpha * 0.45; // Clean paper: what is written matters more than the grain
    drawSurface(r.x + 0.75, r.y + 0.75, r.w - 1.5, r.h - 1.5, corner, SPEECH.paper, 'kraft');
    ctx.globalAlpha = alpha;
    if (tail) { // Nothing between the tail and the panel
        fill(...SPEECH.paper);
        flag();
        ctx.fill();
    }
    pop();
}

// Its left edge at x, or its middle with centred. Returns its width.
function drawSpeakerTag(label, x, y, maxW, size, centred = false) {
    push();
    textFont(UI_FONT);
    textStyle(BOLD);
    textSize(size);
    const w = min(maxW, wordsWidth(label) + size * 1.3), h = size * 1.45, left = centred ? x - w / 2 : x;
    noStroke();
    drawSurface(left, y - h / 2, w, h, 4, UI.walnut, 'walnut');
    noFill();
    stroke(...UI.brass);
    strokeWeight(1);
    rect(left, y - h / 2, w, h, 4);
    noStroke();
    fill(...UI.brass);
    textAlign(CENTER, CENTER);
    fitText(label, left + w / 2, y + 0.5, w - size * 0.7, size, 7);
    pop();
    return w;
}

// The part of a panel its words have, under a tag or not
function speechRoom(r, tagged = true) {
    const { k } = metrics(), top = (tagged ? 11 : 6) * k;
    return { x: r.x + 10 * k, y: r.y + top, w: r.w - 20 * k, h: r.h - top - 5 * k };
}

function speechPages(words, room, least = SPEECH_LEAST * metrics().k) {
    push();
    textFont(UI_FONT);
    textStyle(NORMAL);
    const pages = stripParts(words, room, least);
    pop();
    return pages;
}

function drawSpeechWords(words, room, size, least = SPEECH_LEAST * metrics().k, narrated = false) {
    push();
    textFont(UI_FONT);
    textStyle(NORMAL);
    fill(...(narrated ? SPEECH.soft : SPEECH.ink));
    fitParagraph(words, room, size, least, LEFT);
    pop();
}

// --- The strip ---
// What is on it: { key, lines, count, waits, tour }, or null. It makes way for what happens in the field.
function storyStrip() {
    const inField = gameState === 'growing' || gameState === 'paused';
    if ((inField && mishapScene) || runId === null) return null;
    const step = tourStep();
    const heard = storyTalk && (storyTalk.where ? storyTalk.where === gameState : inField) && { key: storyTalk.id, lines: linesOf(storyTalk), waits: false, tour: null };
    if (heard && storyTalk.where) return heard; // Trimming has one during the tour, too
    if (step && !inField) return gameState === 'shop' && step.inStore && tourWaits(step)
        ? { key: step.id + ':store', lines: step.inStore(), waits: true, tour: `${tourAt(step.id) + 1}/${TOUR.length}` } : null;
    if (step) {
        const waits = tourWaits(step);
        return { key: step.id, lines: step.does && !waits ? [step.otherwise] : linesOf(step), waits, tour: `${tourAt(step.id) + 1}/${TOUR.length}` };
    }
    return heard;
}

// Takes the strip's place from the top of the plants' area, so that it never covers one
function placeStrip(area) {
    if (!storyStrip()) return null;
    const m = metrics();
    const w = min(area.w - m.pad * 2, 680 * m.k);
    const h = min((m.portrait ? 112 : m.short ? 88 : 96) * m.k, area.h * 0.5);
    const strip = { x: area.x + (area.w - w) / 2, y: area.y + m.pad, w, h };
    area.y += h + m.pad;
    area.h -= h + m.pad;
    return strip;
}

// A line in as many parts as it takes to read it at this size: whole sentences where they fit
function stripParts(words, box, size) {
    textSize(size);
    const fits = str => wrapWords(str, box.w).length * size * 1.25 <= box.h;
    if (fits(words)) return [words];
    const parts = [''];
    const open = part => /[.?!”]$/.test(part) ? part : part + '…'; // There is more of this sentence
    for (let piece of words.split(/(?<=[.?!”]) /).flatMap(sentence => fits(sentence) ? [sentence] : sentence.split(' '))) {
        const last = parts[parts.length - 1], next = last ? `${last} ${piece}` : piece;
        if (last && !fits(open(next))) parts.push(piece);
        else parts[parts.length - 1] = next;
    }
    return parts.map((part, i) => i < parts.length - 1 ? open(part) : part);
}

// inHeader: it stands in for the title of a menu, see drawHeader()
function drawStoryStrip(r, inHeader = false) {
    const strip = storyStrip();
    if (!r || !strip) return;
    const m = metrics();
    const { key, lines, waits, tour } = strip;
    storyLine = min(storyLine, lines.length - 1);
    const slim = r.h < 60 * m.k;
    const inset = (slim ? 3 : 6) * m.k;
    const { by, text: whole, mood } = spoken(lines[storyLine]);
    const name = tour ? `${CAST[by].name} • ${tour}` : CAST[by].name;
    const tagSize = (slim ? 10 : 11) * m.k;
    const side = slim ? 70 * m.k : min(r.h - inset * 2, 76 * m.k, r.w * 0.17); // What the speaker has
    const face = min(side, r.h - inset * 2);
    const bw = 58 * m.k, gap = 5 * m.k;
    const bh = min(m.btn, slim ? r.h : r.h - 8);
    const stacked = m.portrait && r.h >= m.btn * 2 + gap + 8;
    const over = slim ? 0 : 6 * m.k; // The tag stands this far over the panel
    const place = count => {
        const colW = count === 0 ? 0 : stacked ? bw : bw * count + gap * (count - 1);
        const x = r.x + inset + side + 9 * m.k;
        const bubble = { x, y: r.y + inset + over, w: r.x + r.w - inset - colW - (count ? 7 * m.k : 0) - x, h: r.h - inset * 2 - over };
        return { bubble, room: speechRoom(bubble, !slim), colW, count, colH: stacked ? bh * count + gap * (count - 1) : bh };
    };
    const least = (slim ? 11.5 : SPEECH_LEAST) * m.k;
    let at = place((waits ? 0 : 1) + (tour ? 1 : 0));
    let parts = speechPages(whole, at.room, least);
    const turns = waits && parts.length > 1; // Nothing to go on to yet, but there is more to read
    if (turns) {
        at = place(at.count + 1);
        parts = speechPages(whole, at.room, least);
    }
    const { bubble, room, colW, colH } = at;
    storyPart = min(storyPart, parts.length - 1);
    const words = parts[storyPart];
    const more = storyPart < parts.length - 1 || storyLine < lines.length - 1;
    const shown = `${key}:${more ? `${storyLine}.${storyPart}` : 'end'}`;
    if (storyShownAt.key !== shown) storyShownAt = { key: shown, at: millis() };
    const fresh = reducedMotion.matches ? 1 : min(1, (millis() - storyShownAt.at) / 300);

    push();
    noStroke();
    fill(0, 0, 0, 90);
    rect(r.x, r.y + 3, r.w, r.h, 10);
    drawSurface(r.x, r.y, r.w, r.h, 10, UI.walnut, 'walnut');
    noFill();
    stroke(...(fresh < 1 ? UI.brass : UI.edge)); // It lights up for a moment when there is something new
    strokeWeight(fresh < 1 ? 2 : 1.5);
    rect(r.x + 1, r.y + 1, r.w - 2, r.h - 2, 9);
    noStroke();
    const mouth = r.y + r.h * 0.56;
    drawSpeechPanel(bubble, { side: 'left', at: mouth, size: 9 * m.k });
    drawPerson(by, { x: r.x + inset + (side - face) / 2, y: r.y + (r.h - face) / 2, w: face, h: face }, true, mood, 'strip');
    if (slim) drawSpeakerTag(name, r.x + inset + side / 2, r.y + r.h - inset - tagSize * 0.6, side + 6 * m.k, tagSize, true);
    else drawSpeakerTag(name, bubble.x + 8 * m.k, bubble.y + 2 * m.k, bubble.w - 16 * m.k, tagSize);
    drawSpeechWords(words, room, 15 * m.k, least);

    const controls = [
        ...(turns ? [['story-more', 'More', 'secondary', () => {
            playButtonSFX('tab');
            storyPart = (storyPart + 1) % parts.length;
        }]] : []),
        ...(waits ? [] : [['story-next', more ? 'Next' : tour ? 'Next' : 'Got it', 'primary', () => {
            playButtonSFX();
            if (storyPart < parts.length - 1) storyPart++;
            else if (more) {
                storyLine++;
                storyPart = 0;
            } else if (tour) nextTourStep();
            else {
                finishTalk(storyTalk);
                if (gameState === 'trim' && focusId === 'story-next') focusId = 'trim-cut'; // Back to work
            }
        }]]),
        ...(tour ? [['story-skip', 'Skip', 'quiet', requestSkipTour]] : [])
    ];
    const made = controls.map(([id, label, look, action], i) => new Button(r.x + r.w - inset - colW + (stacked ? 0 : i * (bw + gap)),
        r.y + (r.h - colH) / 2 + (stacked ? i * (bh + gap) : 0), bw, bh, label, action, look, id));
    buttons.unshift(...made); // First for the keyboard

    pop();
}

// Ring the one control that goes with what Earl is saying, in place of the usual hints
function markStoryTarget() {
    if (modal) return;
    const step = tourStep();
    const aim = step ? (tourWaits(step) ? step.aim : null) : gameState === 'growing' && storyTalk ? storyTalk.aim : null;
    if (!aim || !['growing', 'shop'].includes(gameState)) return;
    const ids = aim();
    const target = ids.map(id => buttons.find(btn => btn.id === id)).find(Boolean);
    if (!target) return;
    for (let btn of buttons) btn.suggested = btn === target;
}

// --- The dialog ---
// It is a modal, so the game waits behind it and nothing else can be pressed
function openStoryDialog(talk, done) {
    openModal({ title: 'Earl', text: '', story: { talk, lines: linesOf(talk), line: 0, page: 0, asking: !!talk.ask, done } });
    focusId = talk.ask && linesOf(talk).length === 1 ? 'story-push' : 'modal-cancel';
}

function answerEarl(pushed) {
    const { talk } = modal.story;
    player.story.choices[talk.id] = pushed ? 'push' : 'agree';
    if (pushed && !talk.plain) reachMilestone('challenge');
    playButtonSFX();
    Object.assign(modal.story, { lines: pushed ? talk.push : talk.agree, line: 0, page: 0, asking: false });
    focusId = 'modal-cancel';
}

function drawStoryDialog() {
    const m = metrics();
    const { story } = modal;
    const btnH = m.btn + 4;
    const area = drawPanel(560 * m.k, (m.portrait ? 430 : 270) * m.k, 'walnut');
    const last = story.line === story.lines.length - 1;
    const foot = area.y + area.h - btnH;
    const room = { x: area.x, y: area.y, w: area.w, h: area.h - btnH - m.gap };
    const { by, text: said, mood } = spoken(story.lines[story.line]);
    const art = m.portrait ? { ...room, h: room.h * 0.5 } : { ...room, w: min(room.h, room.w * 0.36) };
    const over = 10 * m.k, beside = 14 * m.k;
    const bubble = m.portrait ? { ...room, y: room.y + art.h + beside, h: room.h - art.h - beside }
        : { x: room.x + art.w + beside, y: room.y + over, w: room.w - art.w - beside, h: room.h - over };
    const text = speechRoom(bubble), pages = speechPages(said, text, 14 * m.k);
    story.page = min(story.page, pages.length - 1);
    const read = story.page === pages.length - 1;
    drawSpeechPanel(bubble, m.portrait ? { side: 'top', at: bubble.x + bubble.w * 0.68, size: 12 * m.k } : { side: 'left', at: bubble.y + bubble.h * 0.42, size: 12 * m.k });
    drawPerson(by, art, false, mood, 'dialog');
    drawSpeakerTag(CAST[by].title, bubble.x + 10 * m.k, bubble.y, bubble.w - 20 * m.k, 13 * m.k);
    drawSpeechWords(pages[story.page], text, 17 * m.k, 14 * m.k);

    const half = (area.w - m.gap) / 2;
    buttons = story.asking && last && read ? [
        new Button(area.x, foot, half, btnH, story.talk.ask[0], () => answerEarl(true), 'primary', 'story-push'),
        new Button(area.x + half + m.gap, foot, half, btnH, story.talk.ask[1], () => answerEarl(false), 'primary', 'story-agree')
    ] : [new Button(area.x + area.w - half, foot, half, btnH, last && read ? 'Got it' : 'Next', () => {
        if (!last || !read) {
            playButtonSFX();
            if (read) Object.assign(story, { line: story.line + 1, page: 0 });
            else story.page++;
            if (story.asking && story.line === story.lines.length - 1) focusId = 'story-push'; // Or the same button again, if there is more
            return;
        }
        closeModal(modal.opener, 'close');
        story.done();
    }, 'primary', 'modal-cancel')];
}

// --- Art ---
// Pictures are cut down once to the sizes they are shown at
function loadStoryArt({ earl, warehouse, people, scenes, menu, icons, expressions }) {
    const load = (path, ready) => {
        const img = new Image();
        img.onload = () => ready((x, y, w, h, to, corner = 0) => {
            const c = document.createElement('canvas');
            c.width = to;
            c.height = round(to * h / w);
            const ctx = c.getContext('2d');
            ctx.imageSmoothingQuality = 'high';
            if (corner) { // This picture has a background, so it gets a soft edge of its own
                ctx.beginPath();
                ctx.roundRect(0, 0, c.width, c.height, to * corner);
                ctx.clip();
            }
            ctx.drawImage(img, x, y, w, h, 0, 0, c.width, c.height);
            return c;
        }, img.naturalWidth, img);
        img.src = STRAIN_ART_ROOT + path;
    };
    load(earl, (cut, s) => { castArt.earl = { whole: cut(0, 0, s, s, 640), face: cut(0.14 * s, 0.01 * s, 0.6 * s, 0.6 * s, 288) }; });
    if (warehouse) load(warehouse, (cut, s, img) => {
        const part = (x, y, size, to) => cut(x * s, y * s, size * s, size * s, to, 0.06);
        sceneArt.warehouse = { img, columns: 1, rows: 1 };
        castArt.qiao = { whole: part(0.515, 0.03, 0.47, 560), face: part(0.605, 0.025, 0.27, 224) };
        castArt.lamps = { whole: part(0.335, 0.13, 0.28, 336), face: part(0.345, 0.175, 0.16, 192) };
        castArt.boxes = { whole: part(0.04, 0.15, 0.32, 384), face: part(0.15, 0.15, 0.18, 192) };
    });
    for (const { image, columns, cellWidth: w, cellHeight: h, frames } of people || []) load(image, cut => { // gray has a sheet to herself
        frames.forEach((who, i) => {
            const [x, y, size] = PEOPLE_FACES[who] || [0, 0, 1];
            const left = i % columns * w, top = floor(i / columns) * h;
            castArt[who] = { whole: cut(left, top, w, h, 480), face: cut(left + x * w, top + y * h, size * w, size * h, 192) };
        });
    });
    for (const name in scenes) load(scenes[name].image, (cut, s, img) => {
        sceneArt[name] = { img, columns: scenes[name].columns, rows: scenes[name].rows };
        if (name === 'epilogue') castArt.lin = { whole: cut(s * 0.7125, s * 0.3 * 0.9375, s * 0.125, s * 0.125, 272, 0.12), face: cut(s * 0.7125, s * 0.3 * 0.9375, s * 0.125, s * 0.125, 192, 0.12) };
        // The farmhand has no portrait, and is taken from the evening the hooks were empty
        if (name === 'prologue') castArt.hand = { whole: cut(s * 0.828, s * 0.306, s * 0.17, s * 0.17, 272, 0.06), face: cut(s * 0.83, s * 0.31, s * 0.135, s * 0.135, 192, 0.06) };
    });
    if (menu) load(menu, (cut, s, img) => { storyMenuArt = img; });
    if (icons) load(icons.image, cut => icons.frames.forEach((name, i) => {
        storyIcons[name] = cut(i % icons.columns * icons.cell, floor(i / icons.columns) * icons.cell, icons.cell, icons.cell, 128);
    }));
    for (const who in expressions && expressions.sheets) if (CAST[who]) load(expressions.sheets[who], (cut, s, img) => {
        const { columns, cell } = expressions;
        moodArt[who] = { pictures: {}, cut: (mood, face) => cutMood(img, who, mood, face, columns, cell) };
    });
}

// --- Expressions ---
// Every cell of a sheet has the same body in the same place, and the same window is cut out of each, so
// only the face changes. FACES puts that window so that everyone's eyes are at the same height in it.
const FACE_EYES = 0.45; // Of the window's height
const FACES = { // The middle of the head, the height of the eyes, and the window's size, in parts of a cell
    earl: [0.46, 0.297, 0.62], qiao: [0.517, 0.297, 0.6], lamps: [0.47, 0.214, 0.5], boxes: [0.555, 0.245, 0.56], sunny: [0.49, 0.297, 0.68],
    darnell: [0.495, 0.3, 0.58], marty: [0.465, 0.3, 0.6], nina: [0.443, 0.305, 0.63], trent: [0.458, 0.32, 0.66], gray: [0.482, 0.242, 0.5],
    hand: [0.51, 0.34, 0.68], june: [0.465, 0.347, 0.69], kid: [0.5, 0.294, 0.62]
};
const MOOD_NUDGES = { qiao: [[0, 0], [2, 0], [3, 0], [0, 2], [2, 2]] }; // How far a cell was drawn out of place, in pixels
const MOOD_FADE_MS = 140;
const moodArt = {}; // By who: { pictures: those cut so far, cut }, once their sheet has loaded
const moodShown = {}; // By place: { who, mood, from: the one before, at, seen }
const moodOf = (who, mood) => mood === CAST[who].fifth || MOODS.includes(mood) ? mood : 'normal';

function cutMood(img, who, mood, face, columns, cell) {
    const i = mood === CAST[who].fifth ? MOODS.length : MOODS.indexOf(mood);
    const [dx, dy] = (MOOD_NUDGES[who] || [])[i] || [0, 0];
    const [middle, eyes, part] = face ? FACES[who] : [0.5, FACE_EYES, 1];
    const size = part * cell;
    const c = document.createElement('canvas');
    c.width = c.height = face ? 224 : 480;
    const ctx = c.getContext('2d'), k = c.width / size;
    const left = middle * cell - size / 2, top = eyes * cell - size * FACE_EYES;
    ctx.imageSmoothingQuality = 'high';
    ctx.beginPath(); // The window may reach out of the cell, and must not show the next one
    ctx.rect(-left * k, -top * k, cell * k, cell * k);
    ctx.clip();
    ctx.drawImage(img, i % columns * cell + dx, floor(i / columns) * cell + dy, cell, cell, -left * k, -top * k, cell * k, cell * k);
    return c;
}

// Their picture with this expression: from their sheet, or else the one portrait there is, or null
function personArt(who, face, mood) {
    const art = moodArt[who], size = face ? 'face' : 'whole';
    if (!art) return castArt[who] ? castArt[who][size] : null;
    return art.pictures[mood + size] ||= art.cut(mood, face);
}
const PEOPLE_FACES = { gray: [0.2, 0.0, 0.5], nina: [0.1, 0.02, 0.66], trent: [0.12, 0.01, 0.62],  sunny: [0.17, 0.05, 0.7], darnell: [0.2, 0.07, 0.56], marty: [0.17, 0.01, 0.6], june: [0.11, 0.03, 0.65] }; // x, y and size in the cell

// What comes to the field from outside: an atlas cut into its cells
function loadVisitorArt({ image, columns, cellWidth, cellHeight, frames }) {
    const img = new Image();
    img.onload = () => {
        const cut = name => {
            const i = frames.indexOf(name);
            if (i < 0) return null;
            const c = document.createElement('canvas');
            c.width = cellWidth;
            c.height = cellHeight;
            c.getContext('2d').drawImage(img, i % columns * cellWidth, floor(i / columns) * cellHeight, cellWidth, cellHeight, 0, 0, cellWidth, cellHeight);
            return c;
        };
        const alert = cut('doe-alert'), grazing = cut('doe-grazing');
        doeArt = alert && grazing ? { alert, grazing } : null;
        meteorArt = cut('meteor');
    };
    img.src = STRAIN_ART_ROOT + image;
}

// Someone in a box: their face, or all there is of the picture. Until it has loaded, their initials.
// place: a name for where they are talking. There a new expression on the same person is a short dissolve.
function drawPerson(who, box, face, mood = 'normal', place = null) {
    mood = moodOf(who, mood);
    const art = personArt(who, face, mood);
    if (art) {
        const now = millis();
        let was = place && moodShown[place];
        if (place && (!was || was.who !== who || now - was.seen > 400)) was = moodShown[place] = { who, mood, from: null, at: now };
        if (was) {
            if (was.mood !== mood) Object.assign(was, { from: was.mood, mood, at: now });
            was.seen = now;
            const along = reducedMotion.matches ? 1 : (now - was.at) / MOOD_FADE_MS;
            if (was.from && along < 1) { // The new one over the old, which stays whole so that nothing shines through
                drawArtImage(personArt(who, face, was.from), box);
                drawingContext.save();
                drawingContext.globalAlpha *= along;
                drawArtImage(art, box);
                drawingContext.restore();
                return;
            }
        }
        return drawArtImage(art, box);
    }
    if (who === 'kid') return drawKid(box);
    const size = min(box.w, box.h) * 0.8;
    push();
    fill(...UI.raised);
    stroke(...UI.brass);
    strokeWeight(2);
    ellipse(box.x + box.w / 2, box.y + box.h / 2, size, size);
    noStroke();
    fill(...UI.ink);
    textFont(UI_FONT);
    textAlign(CENTER, CENTER);
    textSize(size * 0.38);
    text(CAST[who].mark, box.x + box.w / 2, box.y + box.h / 2);
    pop();
}

// A boy, a hat and a coat that are both too big, and a moustache that is coming off. Drawn in a
// square of 100 by 100.
function drawKid(box) {
    const size = min(box.w, box.h);
    push();
    translate(box.x + (box.w - size) / 2, box.y + (box.h - size) / 2);
    scale(size / 100);
    stroke(24, 20, 24);
    strokeWeight(1.8);
    strokeJoin(ROUND);
    fill(122, 98, 72); // The coat, up to his ears
    beginShape();
    for (let [x, y] of [[8, 99], [14, 76], [34, 64], [66, 64], [86, 76], [92, 99]]) vertex(x, y);
    endShape(CLOSE);
    fill(244, 190, 150);
    ellipse(24, 52, 10, 13);
    ellipse(76, 52, 10, 13);
    ellipse(50, 50, 52, 46);
    fill(98, 78, 58);
    quad(22, 72, 34, 66, 50, 82, 38, 93);
    quad(78, 72, 66, 66, 50, 82, 62, 93);
    line(50, 82, 50, 99);
    fill(255);
    ellipse(39, 47, 16, 17);
    ellipse(61, 47, 16, 17);
    fill(24, 20, 24);
    ellipse(41, 48, 5, 6);
    ellipse(63, 48, 5, 6);
    fill(255); // A wide grin with a brace on it
    arc(50, 62, 22, 14, 0, PI, CHORD);
    strokeWeight(1.1);
    line(41, 64.6, 59, 64.6);
    noFill();
    arc(50, 53, 5, 4, 0, PI);
    noStroke();
    fill(206, 128, 92); // Freckles
    for (let [x, y] of [[30, 57], [33, 60], [35, 56.5], [65, 56.5], [67, 60], [70, 57]]) circle(x, y, 1.7);
    stroke(24, 20, 24);
    push(); // The moustache has come unstuck at one end
    translate(53, 59);
    rotate(0.42);
    fill(70, 48, 34);
    beginShape();
    vertex(0, -1.5);
    bezierVertex(4, -3.5, 9, -1, 11, 1.5);
    bezierVertex(7, 3.5, 3, 3, 0, 1.5);
    bezierVertex(-3, 3, -7, 3.5, -11, 1.5);
    bezierVertex(-9, -1, -4, -3.5, 0, -1.5);
    endShape(CLOSE);
    pop();
    strokeWeight(1.8);
    fill(196, 112, 52); // Hair, and a hat on top of it
    triangle(26, 36, 24, 49, 33, 38);
    triangle(74, 36, 76, 49, 67, 38);
    triangle(44, 35, 48, 42, 54, 35);
    fill(74, 80, 92);
    rect(30, 9, 40, 24, 9, 9, 0, 0);
    fill(40, 44, 54);
    rect(30, 26, 40, 7);
    fill(74, 80, 92);
    ellipse(50, 34, 74, 9);
    pop();
}

// --- Screens ---
function drawModeSelect() {
    push();
    drawMenuBackdrop();
    buttons = [];
    const m = metrics();
    const area = drawHeader('New game', 'How do you want to play?');
    area.h -= m.btn + m.gap;
    const options = [
        { id: 'story', title: 'Story', button: '[play] Play Story', look: 'primary',
            text: 'Earl “Cornbread” Mercer shows you round his Michigan farm, one short step at a time, and has things to say after that. You can skip the tour.' },
        { id: 'free', title: 'Free Grow', button: '[plant] Free Grow', look: 'secondary',
            text: 'The same farm and the same rules, without the tour or the talk. Story can be turned on later from the Pause menu.' }
    ];
    const cols = m.portrait ? 1 : 2, rows = 2 / cols;
    const w = min(400 * m.k, (area.w - m.gap * (cols - 1)) / cols);
    const h = min(330 * m.k, (area.h - m.gap * (rows - 1)) / rows);
    const x0 = area.x + (area.w - cols * w - m.gap * (cols - 1)) / 2;
    const y0 = area.y + (area.h - rows * h - m.gap * (rows - 1)) / 2;
    options.forEach((o, i) => {
        const r = { x: x0 + (i % cols) * (w + m.gap), y: y0 + floor(i / cols) * (h + m.gap), w, h };
        const inset = 12 * m.k;
        const btnY = r.y + r.h - m.btn - inset * 0.7;
        drawCard(r);
        const titleH = 34 * m.k;
        textFont(TITLE_FONT);
        textStyle(NORMAL);
        fill(...UI.ink);
        textAlign(CENTER, CENTER);
        fitText(o.title, r.x + r.w / 2, r.y + titleH / 2 + 4, r.w - inset * 2, 24 * m.k);
        const body = { x: r.x + inset, y: r.y + titleH + 4, w: r.w - inset * 2, h: btnY - r.y - titleH - 10 };
        const artW = min(body.h, body.w * 0.36);
        const art = { ...body, w: artW };
        if (o.id === 'story') drawPerson('earl', art, false);
        else drawMiniPlant(art.x + artW / 2, art.y + art.h / 2 + artW * 0.36, artW / 90, [110, 190, 95]);
        textFont(UI_FONT);
        fill(...UI.ink);
        fitParagraph(o.text, { ...body, x: body.x + artW + inset, w: body.w - artW - inset }, 16 * m.k, 10, LEFT);
        buttons.push(new Button(r.x + inset, btnY, r.w - inset * 2, m.btn, o.button, () => {
            playButtonSFX();
            storyPick = o.id;
            gameState = 'strainSelect';
        }, o.look, 'mode-' + o.id));
    });
    drawFooter(null, 0, 'mode', { label: '[back] Back', action: () => {
        playButtonSFX('close');
        gameState = 'titleScreen';
    } });
    pop();
}

// From the pause menu: the chapters, the clues, and what has been done, with the tour and the switch
// for whether anybody talks at all
let storyTab = 'chapters';
function drawStoryScreen() {
    push();
    if (storyMenuArt) {
        const s = max(width / storyMenuArt.width, height / storyMenuArt.height);
        const w = storyMenuArt.width * s, h = storyMenuArt.height * s;
        drawingContext.drawImage(storyMenuArt, (width - w) / 2, (height - h) / 2, w, h);
        drawingContext.fillStyle = rgbCss(UI.bg, 0.62);
        drawingContext.fillRect(0, 0, width, height);
    } else drawMenuBackdrop();
    buttons = [];
    const m = metrics();
    const { story } = player;
    const info = { chapters: () => `${CHAPTERS.filter(chapterOver).length} of ${CHAPTERS.length} chapters`, clues: () => `${Object.keys(story.clues).length} of ${CLUES.length} clues`,
        progress: () => `${Object.keys(story.milestones).length} of ${STORY_MILESTONES.length} milestones` }[storyTab]();
    const area = drawHeader('Story', info);
    const used = drawTabs(area.y, [{ id: 'chapters', label: '[play] Chapters' }, { id: 'clues', label: '[info] Clues' }, { id: 'progress', label: '[done] Milestones' }], storyTab, id => { storyTab = id; });
    area.y += used;
    area.h -= used + m.btn + m.gap;
    ({ chapters: drawChapters, clues: drawClues, progress: drawMilestones })[storyTab](area);
    pop();
}

function closeStory() {
    playButtonSFX('close');
    gameState = 'paused';
}

function drawChapters(area) {
    const m = metrics();
    const now = CHAPTERS.findIndex(chapter => !chapter.side && !chapterOver(chapter));
    const grid = gridLayout(area, CHAPTERS.length, min(262 * m.k, area.w), 112 * m.k, 420 * m.k, 190 * m.k);
    const { page, items } = pageOf('chapters', CHAPTERS.length, grid);
    for (let { index, cell: r } of items) {
        const chapter = CHAPTERS[index];
        const ready = chapter.scenes.filter(talked), over = chapterOver(chapter);
        const open = ready.length > 0 || index === now || (!!chapter.side && chapter.side());
        const inset = 7 * m.k;
        drawCard(r, index === now ? 'live' : 'plain');
        const top = { x: r.x + inset, y: r.y + inset, w: r.w - inset * 2, h: r.h - inset * 2 - (ready.length ? m.btn + 5 : 0) };
        const pic = { x: top.x, y: top.y, w: min(top.w * 0.4, top.h * 16 / 9), h: top.h };
        pic.h = pic.w * 9 / 16;
        pic.y += (top.h - pic.h) / 2;
        if (ready.length) drawScenePicture(SCENES[chapter.scenes[0]][0], pic);
        else {
            fill(...UI.bg, 200);
            rect(pic.x, pic.y, pic.w, pic.h, 6);
            drawMenuIcon(open ? 'next' : 'lock', pic.x + pic.w / 2, pic.y + pic.h / 2, min(26 * m.k, pic.h * 0.6), open ? UI.brass : UI.soft);
        }
        const x = pic.x + pic.w + 8 * m.k, w = top.x + top.w - x;
        const nameH = min(22 * m.k, top.h * 0.42);
        textFont(UI_FONT);
        textStyle(BOLD);
        textAlign(LEFT, CENTER);
        fill(...(open ? UI.ink : UI.soft));
        fitText(`${index + 1}. ${open ? chapter.name : '???'}`, x, top.y + nameH / 2, w, min(16 * m.k, nameH * 0.8));
        textStyle(NORMAL);
        fill(...UI.soft);
        fitParagraph(over ? chapter.about : open ? chapter.hint() : 'Locked', { x, y: top.y + nameH, w, h: top.h - nameH }, 13.5 * m.k, 9, LEFT);
        const bw = (r.w - inset * 2 - m.gap * (ready.length - 1)) / max(1, ready.length);
        buttons.push(...matchButtons(ready.map((id, i) => new Button(r.x + inset + i * (bw + m.gap), r.y + r.h - inset - m.btn, bw, m.btn,
            `[play] ${ready.length > 1 ? STORY_TALKS.find(talk => talk.id === id).label || CAST[id].name : 'Play scene'}`, () => {
                playButtonSFX('confirm');
                openScene(STORY_TALKS.find(talk => talk.id === id), true);
            }, 'secondary', 'scene-' + id))));
    }
    drawFooter(grid, page, 'chapters', { label: '[back] Back', action: closeStory });
}

function drawClues(area) {
    const m = metrics();
    const grid = gridLayout(area, CLUES.length, min(262 * m.k, area.w), 84 * m.k, 420 * m.k, 150 * m.k);
    const { page, items } = pageOf('clues', CLUES.length, grid);
    for (let { index, cell: r } of items) {
        const { id, name, icon, text: about } = CLUES[index];
        const day = player.story.clues[id], found = day !== undefined;
        const inset = 8 * m.k, size = min(r.h - inset * 2, r.w * 0.26, 76 * m.k);
        drawCard(r, found ? 'plain' : 'locked');
        const box = { x: r.x + inset, y: r.y + (r.h - size) / 2, w: size, h: size };
        if (found && storyIcons[icon]) drawArtImage(storyIcons[icon], box);
        else drawMenuIcon(found ? 'check' : 'lock', box.x + size / 2, box.y + size / 2, size * 0.5, found ? UI.sage : UI.soft);
        const x = box.x + size + 8 * m.k, w = r.x + r.w - inset - x, nameH = 20 * m.k;
        textFont(UI_FONT);
        textStyle(BOLD);
        textAlign(LEFT, CENTER);
        fill(...(found ? UI.ink : UI.soft));
        fitText(found ? `${name}${day === null ? '' : ` • Day ${day}`}` : 'Not found yet', x, r.y + inset + nameH / 2, w, 15 * m.k);
        textStyle(NORMAL);
        fill(...UI.soft);
        fitParagraph(found ? about : 'Somebody in town knows something.', { x, y: r.y + inset + nameH, w, h: r.h - inset * 2 - nameH }, 13.5 * m.k, 9, LEFT);
    }
    drawFooter(grid, page, 'clues', { label: '[back] Back', action: closeStory });
}

function drawMilestones(body) {
    const m = metrics();
    const { story } = player;
    const on = story.mode === 'story';
    const wide = min(body.w, 680 * m.k);
    body = { x: body.x + (body.w - wide) / 2, y: body.y, w: wide, h: body.h };
    drawCard(body);
    body = { x: body.x + m.pad, y: body.y + 4, w: body.w - m.pad * 2, h: body.h - 8 };
    const cols = body.h < STORY_MILESTONES.length * 21 * m.k && !m.portrait ? 2 : 1; // Short windows
    const art = m.portrait ? { ...body, h: body.h * 0.28 } : { ...body, w: body.w * (cols > 1 ? 0.18 : 0.36) };
    drawPerson('earl', art, false);
    const list = m.portrait ? { ...body, y: body.y + art.h + m.gap, h: body.h - art.h - m.gap } : { ...body, x: body.x + art.w + m.gap * 2, w: body.w - art.w - m.gap * 2 };
    const perCol = ceil(STORY_MILESTONES.length / cols), colW = (list.w - m.gap * (cols - 1)) / cols;
    const rowH = min(36 * m.k, list.h / perCol);
    textFont(UI_FONT);
    textAlign(LEFT, CENTER);
    STORY_MILESTONES.forEach(({ id, name, icon }, i) => {
        const day = story.milestones[id], got = day !== undefined;
        const x = list.x + floor(i / perCol) * (colW + m.gap);
        const y = list.y + (list.h - rowH * perCol) / 2 + rowH * (i % perCol + 0.5);
        const size = min(18 * m.k, rowH * 0.7);
        drawMenuIcon(got ? 'check' : icon, x + size / 2, y, size, got ? UI.sage : UI.soft);
        textStyle(got ? BOLD : NORMAL);
        fill(...(got ? UI.ink : UI.soft));
        fitText(`${name}${got && day !== null && cols === 1 ? ` • Day ${day}` : ''}`, x + size + 8 * m.k, y, colW - size - 8 * m.k, min(15 * m.k, rowH * 0.62));
    });
    const f = footerArea(), w = (f.w - m.gap * 2) / 3;
    const row = [];
    const add = (label, action, look, id) => row.push(new Button(f.x + row.length * (w + m.gap), f.y, w, f.h, label, action, look, id));
    const touring = story.step !== null;
    add('[back] Back', closeStory, 'quiet', 'escape');
    add(on ? 'Earl talks: On' : 'Earl talks: Off', () => {
        playButtonSFX();
        story.mode = on ? 'free' : 'story';
        story.last = today();
        storyTalk = null;
        checkpoint();
    }, 'quiet', 'story-mode');
    row[1].selected = on;
    add(touring ? '[next] Skip tour' : talkedTour() ? '[recent] Replay tour' : '[play] Take the tour', () => {
        playButtonSFX('confirm');
        if (touring) return endTour(false);
        startTour(true);
        gamePaused = false;
        gameState = 'growing';
        checkpoint();
    }, 'primary', 'story-tour');
    buttons.push(...matchButtons(row));
}
const talkedTour = () => player.story.milestones.tour !== undefined;

// --- Saves ---
// A complete story from a save. One from before there was a story is a Free Grow game.
function savedStory(from, stats, day, meteor) {
    const story = newStory();
    const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
    if (!object(from)) from = {};
    if (from.mode === 'story') story.mode = 'story';
    if (TOUR.some(step => step.id === from.step)) Object.assign(story, { step: from.step, replay: from.replay === true });
    if (Array.isArray(from.seen)) story.seen = STORY_TALKS.map(talk => talk.id).filter(id => from.seen.includes(id));
    // Before there was a campaign. Whoever was past the start has its opening to look back on, and
    // whoever had met Qiao has what led to him. Nobody is made to sit through it.
    if (!object(from.clues)) {
        const had = [...((story.mode === 'story' || story.seen.length) && story.step !== 'hello' ? ['prologue', 'hired'] : []),
            ...(story.seen.includes('rival') ? ['carton', 'nina', 'trent'] : [])];
        story.seen = STORY_TALKS.map(talk => talk.id).filter(id => story.seen.includes(id) || had.includes(id));
    }
    // The meteor was there before its scenes were
    const fell = [...(meteor.landed !== null ? ['meteor-night'] : []), ...(story.seen.includes('meteor-haze') ? ['meteor-sprout'] : [])];
    story.seen.push(...fell.filter(id => !story.seen.includes(id)));
    if (meteor.claimed !== null) story.milestones.meteor = meteor.claimed;
    for (let { id, clue } of STORY_TALKS) {
        if (!clue || !story.seen.includes(id)) continue;
        const found = object(from.clues) ? from.clues[clue] : null;
        story.clues[clue] = Number.isFinite(found) ? floor(constrain(found, 0, day)) : null;
    }
    for (let { id, ask } of STORY_TALKS) if (ask && object(from.choices) && ['push', 'agree'].includes(from.choices[id])) story.choices[id] = from.choices[id];
    for (let { id, stat } of STORY_MILESTONES) {
        const when = object(from.milestones) ? from.milestones[id] : undefined;
        if (Number.isFinite(when)) story.milestones[id] = floor(constrain(when, 0, day));
        else if (when === null || (stat && stats[stat] > 0)) story.milestones[id] = null; // Done before it was being noted
    }
    story.last = Number.isFinite(from.last) ? floor(constrain(from.last, 0, day)) : day;
    return story;
}

// === STRAIN ART ===
// strainDatabase owns the roster; assets/canna-art/manifest.json maps each strain's slug to its
// images. To add or replace art, add the files and the manifest entry: no screen code changes.
// A strain with no entry, or whose image fails to load, gets the drawn fallback.
const STRAIN_ART_ROOT = 'assets/canna-art/';

function strainSlug(name) {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

let strainArtMap = {}; // slug -> { card, badge } paths, from the manifest
const strainArtCache = {}; // path -> { image } once requested; image stays null until loaded

function loadStrainArt() {
    fetch(STRAIN_ART_ROOT + 'manifest.json')
        .then(response => response.json())
        .then(manifest => {
            loadMenuArt(manifest.menu);
            if (manifest.ui) loadUiArt(manifest.ui);
            for (let entry of manifest.strains) strainArtMap[entry.id] = entry;
            loadAchievementArt(manifest.achievements);
            if (manifest.story) loadStoryArt(manifest.story);
            if (manifest.visitors) loadVisitorArt(manifest.visitors);
            STARTER_STRAINS.forEach(name => strainImage(name, 'card'));
        })
        .catch(error => console.log('Strain art manifest unavailable, using fallback art:', error));
}

// The strain's 'card' or 'badge' image, or null while loading, unmapped or missing.
// Images are fetched the first time a screen asks for them.
function strainImage(name, kind) {
    const entry = strainArtMap[strainSlug(name)];
    const path = entry && entry[kind];
    if (!path) return null;
    if (!strainArtCache[path]) {
        const slot = strainArtCache[path] = { image: null };
        const img = new Image();
        img.onload = () => { slot.image = trimTransparent(img); };
        img.src = STRAIN_ART_ROOT + path;
    }
    return strainArtCache[path].image;
}

// Crop fully transparent margins, so art fills its slot whatever padding it was exported with
function trimTransparent(img) {
    const w = img.naturalWidth, h = img.naturalHeight;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    let data;
    try {
        data = ctx.getImageData(0, 0, w, h).data;
    } catch (e) {
        return img; // Pixels are unreadable when opened from file://
    }
    let left = w, right = -1, top = h, bottom = -1;
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            if (data[(y * w + x) * 4 + 3] > 16) {
                left = min(left, x);
                right = max(right, x);
                top = min(top, y);
                bottom = y;
            }
        }
    }
    if (right < 0) return null; // Blank image: treat as missing
    const out = document.createElement('canvas');
    out.width = right - left + 1;
    out.height = bottom - top + 1;
    out.getContext('2d').drawImage(c, -left, -top);
    return out;
}

function drawArtImage(image, box) {
    const ctx = drawingContext;
    const s = min(box.w / image.width, box.h / image.height);
    const w = image.width * s, h = image.height * s;
    ctx.save();
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, h);
    ctx.restore();
}

function drawStrainPortrait(name, box) {
    const image = strainImage(name, 'card');
    if (image) return drawArtImage(image, box);
    // Fallback: a framed plant and badge in the strain's own colour, in the same shape as the art
    const c = strainDatabase[name].color;
    const h = min(box.h, box.w * 1.85);
    box = { x: box.x, y: box.y + (box.h - h) / 2, w: box.w, h };
    push();
    fill(14, 20, 17);
    stroke(...c);
    strokeWeight(2);
    rect(box.x + 1, box.y + 1, box.w - 2, box.h - 2, 6);
    noFill();
    stroke(...c, 90);
    strokeWeight(1);
    rect(box.x + 4, box.y + 4, box.w - 8, box.h - 8, 4);
    const crest = min(box.w * 0.55, box.h * 0.32);
    drawBadgeFallback(name, box.x + box.w / 2, box.y + 8 + crest / 2, crest);
    drawMiniPlant(box.x + box.w / 2, box.y + box.h * 0.86, min(box.w * 0.8 / 76, box.h * 0.45 / 60), c);
    pop();
}

// The strain's initials in a ring of its colour
function drawBadgeFallback(name, x, y, size) {
    const words = name.split(/[^A-Za-z0-9]+/).filter(Boolean);
    const initials = words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2);
    push();
    fill(14, 20, 17);
    stroke(...strainDatabase[name].color);
    strokeWeight(max(1.5, size * 0.05));
    ellipse(x, y, size * 0.92, size * 0.92);
    noStroke();
    fill(255);
    textFont(UI_FONT);
    textAlign(CENTER, CENTER);
    textSize(max(9, size * 0.38));
    text(initials.toUpperCase(), x, y);
    pop();
}

// Round strain badge centred on (x, y). frostPlus adds a worded ribbon when there is room.
function drawStrainBadge(name, x, y, size, frostPlus = false) {
    const image = strainImage(name, 'badge');
    push();
    if (image) {
        drawArtImage(image, { x: x - size / 2, y: y - size / 2, w: size, h: size });
    } else {
        drawBadgeFallback(name, x, y, size);
    }
    if (frostPlus && size >= 40) drawFrostPlusTag(x, y + size * 0.42, size, max(12, size * 0.26));
    pop();
}

function drawFrostPlusTag(x, y, w, h) {
    push();
    fill(215, 238, 255);
    stroke(20, 60, 100);
    strokeWeight(1.5);
    rect(x - w / 2, y - h / 2, w, h, h / 2);
    noStroke();
    fill(15, 45, 80);
    textFont(UI_FONT);
    textAlign(CENTER, CENTER);
    fitText('FROST+', x, y, w - 6, h * 0.72, 8);
    pop();
}

// === STRAIN CARDS ===
let pickedCard = null; // 'screen:strain' of the card the player has picked out
let pickedPart = 0; // Which part of its stats is showing

function frostPotency(potency, frostPlus) {
    return min(100, potency + (frostPlus ? FROST.potencyBonus : 0));
}

function strainFacts(name, frostPlus) {
    const d = strainDatabase[name], speed = growthSpeed(name);
    if (speed > 1) return [ // What sets it apart comes first
        `Growth: ${speed}x speed`, `Frost: ${round(frostResistance(name) * 100)}% resist`, `Value: $${d.price + (frostPlus ? FROST.priceBonus : 0)}/g`, `Potency: ${frostPotency(d.potency, frostPlus)}%`,
        `Rarity: ${d.rarity}`, `Skill: ${d.difficulty}`, `Flower: ${round(d.flowering / speed)}d`, `Buds: ${d.budDensity}`
    ];
    return [
        `Potency: ${frostPotency(d.potency, frostPlus)}%`, `Rarity: ${d.rarity}`, `Skill: ${d.difficulty}`, `Value: $${d.price + (frostPlus ? FROST.priceBonus : 0)}/g`,
        `Growth: ${d.growthRate}x`, `Flower: ${d.flowering}d`, `Leaf: ${d.leafShape}`, `Buds: ${d.budDensity}`
    ];
}

// A strain's name across the top of its card, on two lines if one would be too small to read
function drawCardName(name, box) {
    const m = metrics();
    push();
    textStyle(BOLD);
    textAlign(CENTER, CENTER);
    textSize(11 * m.k);
    if (wordsWidth(name) > box.w) fitParagraph(name, box, 11 * m.k, 9);
    else fitText(name, box.x + box.w / 2, box.y + box.h / 2, box.w, 15 * m.k);
    pop();
}

// A stat as a quiet name and a strong value on one line, shrunk together to fit
function drawStat(label, value, x, y, w, size) {
    push();
    textSize(size);
    textStyle(BOLD);
    const valueW = wordsWidth(value);
    textStyle(NORMAL);
    size = max(9, min(size, size * (w - 5) / (wordsWidth(label) + valueW) * 0.97));
    fill(...UI.soft);
    textAlign(LEFT, CENTER);
    textSize(size);
    drawWords(label, x, y);
    const left = w - wordsWidth(label) - 5;
    textStyle(BOLD);
    fill(...UI.ink);
    textAlign(RIGHT, CENTER);
    fitText(value, x + w, y, left, size, 9);
    pop();
}

// The one strain card used by starter selection, the catalog and seed selection.
// o: { screen, name, locked, frostPlus, count, action: { label, id, run, note, dimmed } }
// A locked card can have its own title and hint. art: true shows its badge. pick: what tapping it does.
// Tapping a card picks it. If the card is too small for every stat, each tap shows the next part.
function drawStrainCard(r, o) {
    const m = metrics();
    const data = strainDatabase[o.name];
    const key = `${o.screen}:${o.name}${o.frostPlus && o.count ? '+' : ''}`;
    const picked = !o.locked && pickedCard === key;
    const inset = 7 * m.k;
    const nameH = 27 * m.k;
    const actionH = o.action ? m.btn + 7 : 0;
    const body = { x: r.x + inset, y: r.y + nameH + 2, w: r.w - inset * 2, h: r.h - nameH - actionH - 8 };

    push();
    textFont(UI_FONT);
    textStyle(NORMAL);

    if (o.locked) {
        // Locked: dashed edge, padlock, the word, and the hint in place of art and stats
        drawCard(r, 'locked');
        fill(...UI.ink);
        textAlign(CENTER, CENTER);
        textStyle(BOLD);
        drawCardName(`[${o.pinned ? 'goal' : 'lock'}] ${o.title || 'Locked'}`, { x: body.x, y: r.y + 2, w: body.w, h: nameH });
        textStyle(NORMAL);
        fill(...UI.soft);
        if (o.art) {
            const beside = body.h < 88 * m.k; // Too short for the badge and the hint one above the other
            const badge = beside ? min(body.h, body.w * 0.34) : min(body.h * 0.46, body.w * 0.6);
            drawingContext.globalAlpha = 0.6;
            drawStrainBadge(o.name, beside ? body.x + badge / 2 : r.x + r.w / 2, body.y + (beside ? body.h : badge) / 2, badge);
            drawingContext.globalAlpha = 1;
            if (beside) {
                body.x += badge + 5;
                body.w -= badge + 5;
            } else {
                body.y += badge + 3;
                body.h -= badge + 3;
            }
        }
        fitParagraph(o.hint || recipeHint(o.name), body, 13 * m.k);
        pop();
        if (o.pick) {
            const btn = new Button(r.x, r.y, r.w, r.h, '', o.pick, 'quiet', 'card-' + key);
            btn.ghost = true;
            buttons.push(btn);
        }
        return;
    }

    drawCard(r, picked ? 'picked' : 'plain');
    fill(...data.color); // The strain's own colour, as a rule under its name
    rect(body.x, r.y + nameH - 2, body.w, 2, 1);
    fill(...(picked ? UI.brass : UI.ink));
    drawCardName((picked ? '[check] ' : '') + o.name, { x: body.x, y: r.y + 1, w: body.w, h: nameH - 4 });

    // Art on the left: the portrait, or the badge when the card is too short for one
    const tall = body.h >= 60 * m.k;
    const artW = tall ? min(body.h * 0.53, body.w * (body.w >= 190 * m.k ? 0.44 : 0.38)) : min(body.h, body.w * 0.36);
    if (tall) drawStrainPortrait(o.name, { x: body.x, y: body.y, w: artW, h: body.h });
    else drawStrainBadge(o.name, body.x + artW / 2, body.y + body.h / 2, artW);

    const facts = strainFacts(o.name, o.frostPlus && o.count); // FROST+ seeds show their bonuses; the catalog shows base stats
    // On very short cards FROST+ shares a line with the seed count instead of having its own tag
    const tight = body.h < 13 * m.k * (2 + (o.count ? 1 : 0) + (o.frostPlus ? 1 : 0));
    const tagged = o.frostPlus && !tight;
    const lead = [[tight && o.frostPlus && 'FROST+', o.count && `Seeds: ${o.count}`].filter(Boolean).join(' • ')].filter(Boolean);
    const slots = floor(body.h / (13 * m.k)) - lead.length - (tagged ? 1 : 0);
    const perPart = slots >= 8 ? 8 : slots >= 4 ? 4 : slots >= 2 ? 2 : 1;
    const parts = facts.length / perPart;
    const part = picked ? min(pickedPart, parts - 1) : 0;
    const lines = [...lead, ...facts.slice(part * perPart, (part + 1) * perPart)];
    if (parts > 1) { // Which part of the stats is showing
        const pill = { w: 26 * m.k, h: 14 * m.k };
        const px = body.x + artW / 2, py = body.y + body.h - pill.h / 2;
        fill(...UI.bg, 225);
        rect(px - pill.w / 2, py - pill.h / 2, pill.w, pill.h, pill.h / 2);
        fill(...UI.ink);
        textAlign(CENTER, CENTER);
        textSize(10 * m.k);
        text(`${part + 1}/${parts}`, px, py);
    }
    const rows = lines.length + (tagged ? 1 : 0);
    const lineH = min(body.h / rows, 24 * m.k);
    const textX = body.x + artW + 7 * m.k;
    const textW = min(r.x + r.w - inset - textX, 170 * m.k);
    let y = body.y + (body.h - lineH * rows) / 2 + lineH / 2;
    if (tagged) {
        drawFrostPlusTag(textX + min(textW, 74 * m.k) / 2, y, min(textW, 74 * m.k), min(lineH, 17 * m.k));
        y += lineH;
    }
    // One size for the whole list, set by its longest line
    let size = min(14 * m.k, lineH * 0.88);
    textStyle(BOLD);
    textSize(size);
    const longest = max(...lines.map(line => wordsWidth(line)));
    textStyle(NORMAL);
    size = constrain(size * textW / longest, min(size, 9.5), size);
    for (let line of lines) {
        const [label, value] = line.split(': ');
        if (value) drawStat(label, value, textX, y, textW, size);
        else {
            fill(...UI.ink);
            textAlign(LEFT, CENTER);
            fitText(line, textX, y, textW, size, 9);
        }
        y += lineH;
    }

    const pick = new Button(r.x, r.y, r.w, r.h - actionH, '', () => {
        playButtonSFX('tab');
        const next = picked ? part + 1 : min(1, parts - 1);
        pickedCard = next < parts ? key : null;
        pickedPart = next;
    }, 'quiet', 'card-' + key);
    pick.ghost = true;
    buttons.push(pick);
    if (o.action) {
        const btn = new Button(r.x + inset, r.y + r.h - m.btn - 6, r.w - inset * 2, m.btn, o.action.label, o.action.run, 'primary', o.action.id);
        btn.note = o.action.note || '';
        btn.dimmed = btn.locked = !!o.action.dimmed;
        buttons.push(btn);
    }
    pop();
}

// A row of tabs: [{ id, label, note }]. The active one has a check mark as well as its colour.
function drawTabs(y, tabs, active, choose) {
    const m = metrics();
    const f = footerArea();
    const w = (f.w - m.gap * (tabs.length - 1)) / tabs.length;
    const row = tabs.map((tab, i) => {
        const on = tab.id === active;
        const btn = new Button(f.x + i * (w + m.gap), y, w, m.btn, tab.label, () => {
            playButtonSFX('tab');
            choose(tab.id);
        }, 'quiet', 'tab-' + tab.id);
        btn.selected = on;
        btn.note = tab.note || '';
        return btn;
    });
    buttons.push(...matchButtons(row));
    return m.btn + m.gap;
}

// Strains the player has harvested as FROST+
function frostPlusStrains(owner) {
    return owner.frostPlusStrains || [];
}

// === ACHIEVEMENTS ===
// Game actions call recordAchievement() after they succeed; nothing here is checked while drawing.
// Progress lives in player.achievements, inside the normal save: { version, stats, earned }.
// earned maps an id to the calendar day it was earned, or null when credited from an older save.
// Ids and stat names are saved, so never rename them. frame is the art's id in the manifest.
const YEAR_DAYS = SEASON_DAYS * SEASONS.length;
const ACHIEVEMENTS = [
    { id: 'first-grow', name: 'First Roots', text: 'Plant your first seed', frame: 'first-grow', icon: 'plant', target: 1, progress: s => s.planted },
    { id: 'first-harvest', name: 'First Harvest', text: 'Harvest a mature plant', frame: 'first-harvest', icon: 'harvest', target: 1, progress: s => s.harvests },
    { id: 'first-sale', name: 'Open for Business', text: 'Sell a harvest at the store', frame: 'first-sale', icon: 'sell', target: 1, progress: s => s.sales },
    { id: 'indoor-harvest', name: 'Lamp Light', text: 'Harvest a plant grown indoors', frame: 'indoor', icon: 'indoor', target: 1, progress: s => s.indoorHarvests },
    { id: 'outdoor-harvest', name: 'Field Day', text: 'Harvest a plant grown outdoors', frame: 'outdoor', icon: 'outdoor', target: 1, progress: s => s.outdoorHarvests },
    { id: 'frost-plus', name: 'Cold Snap', text: 'Harvest a FROST+ plant', frame: 'frost-plus', icon: 'frost', target: 1, progress: s => s.frostHarvests },
    { id: 'first-hybrid', name: 'Crossbreeder', text: 'Breed a hybrid in the lab', frame: 'breeding', icon: 'breed', target: 1, progress: s => s.hybrids },
    { id: 'strain-collector', name: 'Strain Collector', text: 'Unlock 10 strains', frame: 'collection', icon: 'journal', target: 10, unit: 'strains', progress: (s, owner) => owner.unlockedStrains.length },
    { id: 'lifetime-sales', name: 'Cash Crop', text: 'Earn $25,000 from sales', frame: 'lifetime-sales', icon: 'cash', target: 25000, unit: '$', progress: s => s.salesTotal },
    { id: 'lifetime-yield', name: 'Bumper Crop', text: 'Harvest 2,500g in total', frame: 'lifetime-yield', icon: 'supplies', target: 2500, unit: 'g', progress: s => s.yieldTotal },
    { id: 'max-lights', name: 'Full Power', text: 'Upgrade lights to 150%', frame: 'max-lights', icon: 'light', target: 1, progress: (s, owner) => owner.inventory.lights.power >= 150 ? 1 : 0 },
    { id: 'season-cycle', name: 'Four Seasons', text: `Play through ${YEAR_DAYS} days, a full year`, frame: 'seasons', icon: 'recent', target: YEAR_DAYS, unit: 'days', progress: s => s.days },
    { id: 'pest-control', name: 'Clean Leaves', text: 'Spray a plant until it has no pests', icon: 'pests', target: 1, progress: s => s.pestsCleared },
    { id: 'premium-sale', name: 'Top Dollar', text: 'Sell to a buyer paying over base price', icon: 'buyer', target: 1, progress: s => s.premiumSales },
    { id: 'order-filled', name: 'Special Delivery', text: "Fill a buyer's whole order", icon: 'order', target: 1, progress: s => s.ordersFilled },
    { id: 'frost-five', name: 'Winter Garden', text: 'Harvest 5 different strains as FROST+', icon: 'frost', target: 5, unit: 'strains', progress: (s, owner) => frostPlusStrains(owner).length },
    { id: 'canna-gold', name: 'Gold Standard', text: 'Breed CANNA GOLD', icon: 'goal', strain: 'CANNA GOLD', target: 1, progress: (s, owner) => owner.unlockedStrains.includes('CANNA GOLD') ? 1 : 0 },
    { id: 'full-collection', name: 'Living Library', text: 'Discover every strain', icon: 'journal', target: ROSTER.length, unit: 'strains', progress: (s, owner) => rosterFound(owner).length },
    { id: 'fifth-tray', name: 'Room to Grow', text: 'Buy the fifth tray', icon: 'tray', target: 1, progress: (s, owner) => owner.inventory.extraTray ? 1 : 0 },
    { id: 'full-house', name: 'Full House', text: 'Harvest while all 5 trays are in use', icon: 'supplies', target: 1, progress: s => s.fullHarvests }
];
const ACHIEVEMENT_STATS = ['planted', 'harvests', 'indoorHarvests', 'outdoorHarvests', 'frostHarvests', 'yieldTotal', 'sales', 'salesTotal', 'hybrids', 'days',
    'pestsCleared', 'premiumSales', 'ordersFilled', 'fullHarvests'];

// Counts added after the first ones, as far as the rest of a save proves them. The journal lists
// orders that were filled, and an open order that has taken something was sold to. Cleared pests and
// harvests from a full farm left no trace, so those start at nothing.
function provenOrderStats(owner) {
    const filled = owner.journal.log.filter(event => event.kind === 'order').length;
    const begun = (owner.market || []).filter(order => order.left >= 1 && order.left < order.size).length;
    return { ordersFilled: filled, premiumSales: filled + begun };
}

// What a save from before achievements proves, and no more. Money starts at $500 and only sales
// add to it, so anything above that, plus the light upgrade, is a floor for lifetime sales.
// Where past harvests were grown and how long was spent playing were never recorded.
function legacyAchievementStats(owner, plantCount) {
    const stock = owner.harvestedWeed;
    const sold = max(0, owner.money + (owner.inventory.lights.power >= 150 ? 200 : 0) - 500);
    const frost = frostPlusStrains(owner).length > 0 || stock.some(w => w.frostPlus);
    const hybrids = rosterFound(owner).filter(name => !STARTER_STRAINS.includes(name)).length;
    const harvested = max(stock.length, owner.completedFirstHarvest || sold > 0 || frost ? 1 : 0);
    return {
        planted: max(plantCount, harvested, hybrids ? 2 : 0),
        harvests: harvested,
        frostHarvests: frost ? 1 : 0,
        yieldTotal: stock.reduce((sum, w) => sum + (Number.isFinite(w.amount) ? w.amount : 0), 0),
        sales: sold > 0 ? 1 : 0,
        salesTotal: sold,
        hybrids
    };
}

// A well-formed record for this player, whatever the save held. Does not change the player.
function achievementRecord(owner, plantCount = 0) {
    const saved = owner.achievements;
    const known = saved && typeof saved === 'object' && saved.stats && typeof saved.stats === 'object';
    const from = { ...provenOrderStats(owner), ...(known ? saved.stats : legacyAchievementStats(owner, plantCount)) };
    const stats = {};
    for (let key of ACHIEVEMENT_STATS) stats[key] = Number.isFinite(from[key]) ? constrain(from[key], 0, 1e15) : 0;
    const earned = known && saved.earned && typeof saved.earned === 'object' && !Array.isArray(saved.earned)
        ? Object.fromEntries(Object.entries(saved.earned).map(([id, day]) => [id, Number.isFinite(day) ? day : null])) : {};
    return { version: 1, stats, earned };
}

// Add every achievement whose target is met to record.earned, and return the new ones
function earnAchievements(record, owner, day) {
    const fresh = ACHIEVEMENTS.filter(a => !(a.id in record.earned) && a.progress(record.stats, owner) >= a.target);
    for (let a of fresh) record.earned[a.id] = day;
    return fresh;
}

// Achievements last beyond one run: a new one starts from a copy of the saved game's record. The
// saved game itself is not touched.
function carriedAchievements() {
    const save = readSave();
    if (!save) return achievementRecord(player);
    earnAchievements(save.player.achievements, save.player, null);
    return save.player.achievements;
}

// stats: amounts to add, e.g. { sales: 1, salesTotal: 250 }. Call once, after the action succeeds.
// Also the run's autosave: every action worth a checkpoint ends here. A day passing is not one,
// unless it earned something.
function recordAchievement(stats = {}) {
    if (!player.achievements) player.achievements = achievementRecord(player);
    const record = player.achievements;
    for (let key in stats) record.stats[key] += stats[key];
    helpIfStuck();
    const fresh = earnAchievements(record, player, floor(gameTime / DAY_TICKS));
    if (fresh.length) announceAchievements(fresh, '');
    // The whole run is saved together, so what is earned always matches its stats and money
    if (fresh.length || !('days' in stats)) checkpoint();
}

// With nothing growing, no seeds and too little to buy one, the game could not go on
function helpIfStuck() {
    const worth = player.money + player.harvestedWeed.reduce((sum, batch) => sum + batch.amount * batch.price, 0);
    if (plants.length || player.inventory.seeds.length || worth >= STARTER_SEED_PRICE) return false;
    player.inventory.seeds.push({ strain: STARTER_STRAINS[0], gender: null, quality: 1 });
    addNotification(`[seeds] Out of seeds and cash? A neighbour gives you a ${STARTER_STRAINS[0]} seed.`, 'success', { strain: STARTER_STRAINS[0] });
    return true;
}

function announceAchievements(list, suffix) {
    const many = list.length > 3;
    if (many) list = [...list].reverse(); // The later ones take longer to earn, so those are named
    const names = many ? `${list[0].name}, ${list[1].name} and ${list.length - 2} more` : list.map(a => a.name).join(', ');
    addNotification(list.length === 1 ? `Achievement: ${names}${suffix}` : `${list.length} achievements${suffix}: ${names}`,
        'achievement', { achievement: list[0].id });
}

// One step of the game clock. Finishing a calendar day in play is an event; days that pass on
// the title and setup screens do not count.
const PLAY_STATES = ['growing', 'shop', 'hybridization', 'seedSelect'];
const AUTOSAVE_DAYS = 5; // A minute of play
function advanceClock() {
    const day = today();
    gameTime += timeSpeed;
    if (today() === day || !PLAY_STATES.includes(gameState)) return;
    recordAchievement({ days: 1 });
    // New orders are saved as soon as they appear, and growth now and then, in case the game is cut off
    if (refreshMarket() || today() % AUTOSAVE_DAYS === 0) checkpoint();
}

// --- Achievement art ---
let achievementSheet = null; // The manifest's entry: image, columns, cell size and frame ids
const achievementIcons = {}; // frame id -> small canvas

function loadAchievementArt(sheet) {
    if (!sheet || !Array.isArray(sheet.frames)) return;
    achievementSheet = sheet;
    const img = new Image();
    img.onload = () => {
        if (img.naturalWidth !== sheet.columns * sheet.cellWidth || img.naturalHeight !== sheet.rows * sheet.cellHeight) return;
        sheet.frames.forEach((id, i) => {
            const c = document.createElement('canvas');
            c.width = c.height = 144;
            const ctx = c.getContext('2d');
            ctx.imageSmoothingQuality = 'high';
            const inset = sheet.cellWidth * 0.09; // Transparent margin around each medal
            ctx.drawImage(img, i % sheet.columns * sheet.cellWidth + inset, floor(i / sheet.columns) * sheet.cellHeight + inset,
                sheet.cellWidth - inset * 2, sheet.cellHeight - inset * 2, 0, 0, 144, 144);
            achievementIcons[id] = c;
        });
    };
    img.src = STRAIN_ART_ROOT + sheet.image;
}

// Medal centred on (x, y): the atlas frame, or an emoji in the same bronze ring
function drawAchievementIcon(a, x, y, size, locked = false) {
    const ctx = drawingContext;
    const art = achievementIcons[a.frame];
    push();
    if (locked) ctx.globalAlpha *= 0.4;
    if (a.strain) drawStrainBadge(a.strain, x, y, size * 0.96);
    else if (art) {
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(art, x - size / 2, y - size / 2, size, size);
    } else {
        fill(38, 36, 34);
        stroke(186, 116, 58);
        strokeWeight(max(1.5, size * 0.055));
        ellipse(x, y, size * 0.94, size * 0.94);
        noStroke();
        drawMenuIcon(a.icon, x, y, size * 0.54, UI.brass);
    }
    pop();
}

// --- Achievement screen ---
function achievementAmount(value, a) {
    const n = floor(value).toLocaleString('en-US');
    return a.unit === '$' ? `$${n}` : a.unit === 'g' ? `${n}g` : n;
}

let trophyTab = 'all'; // 'all', 'earned' or 'progress'
let titleAchievements = null; // { owner, record } shown when opened from the title screen

function openAchievements(from) {
    playButtonSFX();
    previousGameState = from;
    trophyTab = 'all';
    for (let tab of ['all', 'earned', 'progress']) delete pageAnchors['achievements-' + tab];
    titleAchievements = null;
    if (from === 'titleScreen') {
        const save = readSave();
        if (save) {
            earnAchievements(save.player.achievements, save.player, null);
            titleAchievements = { owner: save.player, record: save.player.achievements };
        }
    }
    gameState = 'achievements';
}

function drawAchievementsScreen() {
    push();
    drawMenuBackdrop();
    buttons = [];

    const m = metrics();
    const { owner, record } = titleAchievements || { owner: player, record: player.achievements || achievementRecord(player) };
    const states = ACHIEVEMENTS.map(a => {
        const earned = a.id in record.earned;
        return { a, earned, progress: earned ? a.target : min(a.target, a.progress(record.stats, owner)) };
    });
    const done = states.filter(state => state.earned);
    // Nearest to being earned first
    const open = states.filter(state => !state.earned).sort((p, q) => q.progress / q.a.target - p.progress / p.a.target);
    const area = drawHeader('Achievements', `Earned: ${done.length} / ${states.length}`);
    const used = drawTabs(area.y, [
        { id: 'all', label: `[achievements] All ${states.length}` }, { id: 'earned', label: `[done] Earned ${done.length}` }, { id: 'progress', label: `[goal] In Progress ${open.length}` }
    ], trophyTab, id => { trophyTab = id; });
    area.y += used;
    area.h -= used + m.btn + m.gap;

    const list = { all: states, earned: done, progress: open }[trophyTab];
    const key = 'achievements-' + trophyTab;
    const grid = gridLayout(area, max(1, list.length), 200 * m.k, 66 * m.k, 420 * m.k, 104 * m.k);
    const { page, items } = pageOf(key, list.length, grid);
    if (!list.length) {
        fill(...UI.ink);
        textFont(UI_FONT);
        fitParagraph(trophyTab === 'earned' ? 'Nothing earned yet. Plant your first seed to begin.' : 'Every achievement is earned!', area, 18 * m.k);
    }
    for (let { index, cell } of items) {
        const { a, earned, progress } = list[index];
        drawAchievementCard(cell, a, earned, record.earned[a.id], progress);
    }

    const from = previousGameState === 'titleScreen' ? 'titleScreen' : 'paused';
    drawFooter(grid, page, key, { label: '[back] Back', action: () => {
        playButtonSFX('close');
        gameState = from;
    } });
    pop();
}

// Earned: solid brass edge, check mark and "EARNED". Otherwise a dashed edge, and how far along it is.
function drawAchievementCard(r, a, earned, day, progress) {
    const m = metrics();
    push();
    drawCard(r, earned ? 'earned' : 'locked');

    const icon = min(r.h - 14, r.w * 0.27, 84 * m.k);
    drawAchievementIcon(a, r.x + 8 + icon / 2, r.y + r.h / 2, icon, !earned);
    const x = r.x + icon + 16;
    const w = r.x + r.w - 9 - x;
    const row = f => r.y + 5 + (r.h - 10) * f;
    textFont(UI_FONT);
    textStyle(BOLD);
    textAlign(LEFT, CENTER);
    fill(...UI.ink);
    fitText(a.name, x, row(0.14), w, 16 * m.k);
    textStyle(NORMAL);
    fill(...UI.soft);
    fitParagraph(a.text, { x, y: row(0.27), w, h: row(0.66) - row(0.27) }, 13 * m.k, 9, LEFT); // Two lines on a narrow card

    const full = earned ? a.target : progress;
    const bar = { x, y: row(0.69), w, h: 5 * m.k };
    fill(...UI.bg);
    rect(bar.x, bar.y, bar.w, bar.h, bar.h / 2);
    if (full > 0) {
        fill(...(earned ? UI.brass : UI.sage));
        rect(bar.x, bar.y, max(bar.h, bar.w * full / a.target), bar.h, bar.h / 2);
    }
    fill(...UI.ink);
    const status = earned ? (Number.isFinite(day) ? `[done] EARNED • Day ${day}` : '[done] EARNED') : full > 0 ? `[recent] ${constrain(floor(full / a.target * 100), 1, 99)}%` : '[lock] NOT YET';
    if (earned) fitText(status, x, row(0.89), w, 12 * m.k);
    else { // The amount has first call on the room
        const amount = `${achievementAmount(full, a)} / ${achievementAmount(a.target, a)}${a.unit && a.unit.length > 1 ? ` ${a.unit}` : ''}`;
        textSize(10);
        const share = wordsWidth(status) / (wordsWidth(status) + textWidth(amount) + 8);
        fitText(status, x, row(0.89), w * share, 12 * m.k);
        textAlign(RIGHT, CENTER);
        fitText(amount, x + w, row(0.89), w * (1 - share) - 4, 12 * m.k);
    }
    pop();
}

// === NOTIFICATION SYSTEM ===
// One message shows at a time. All times are milliseconds on the clock, not frames, and count only
// while a message can be seen, or for one that waits, while another has the place.
const TOAST = {
    routine: { life: 1300, wait: 3500 }, // wait: how long it may queue before it is out of date
    alert: { life: 2500, wait: 8000 }, // Warnings and achievements
    perLetter: 10, // More for a message longer than 20 letters...
    longest: 500, // ...up to this much
    fade: 180, // The end of its life
    settled: 1000 // A warning seen for this long lets the answer to a refused press come first
};
let toastsShown = []; // Those on screen in the last frame
let toastFrame = null; // When that was, or null after a break

// A refusal is routine, but trouble with the save or the browser is marked as a warning
const isWarning = n => n.type === 'warning' || (n.type === 'error' && n.message.startsWith('[warning]'));
const isAlert = n => isWarning(n) || n.type === 'achievement';

// strain or achievement, when given, puts that badge or medal beside the message.
// about: the subject, and plant: which plant, if a newer message on the same one takes over from it.
// Without that, messages that differ only in their numbers do.
function addNotification(message, type = 'info', { strain = null, achievement = null, about = null, plant = null } = {}) {
    const subject = type === 'error' ? 'error' : about || message.replace(/[\d.,]+/g, '#');
    const notif = { message, type, strain, achievement, subject, plant, seen: 0, waited: 0, life: 0, alpha: 255 };
    const base = isAlert(notif) ? TOAST.alert : TOAST.routine;
    notif.life = base.life + constrain((message.replace(/^\[\w+\] /, '').length - 20) * TOAST.perLetter, 0, TOAST.longest);
    notif.wait = base.wait;
    const at = notifications.findIndex(n => n.subject === subject && n.plant === plant);
    if (at === -1) notifications.push(notif);
    else notifications[at] = notif; // In the same place, with its time over again

    if (type === 'error') {
        playCue('reject');
        buzz('reject');
    } else if (type === 'achievement') {
        playCue('achievement');
        buzz('achievement');
    } else {
        playCue('notice');
        const ctx = type === 'warning' && audioSettings.sfxEnabled && audioSettings.sfxVolume > 0 && liveAudio();
        if (ctx) duckMusic(ctx.currentTime + 1.2);
    }
}

// Take away a message that no longer holds
function dropNotifications({ about, plant }) {
    notifications = notifications.filter(n => n.plant !== plant || n.subject !== about);
}

// The player has gone to another screen. What was said there and not yet read is out of date,
// except for warnings and achievements. The title starts afresh. earlier: those from before the press.
function leaveNotifications(earlier) {
    notifications = notifications.filter(n => !earlier.includes(n) ||
        (gameState !== 'titleScreen' && (isAlert(n) || (n.type !== 'error' && n.seen > 0))));
}

// Warnings come first, each to its end and in order. The answer to a refused press comes next, or
// before a warning that has been seen for long enough. Then the rest in order.
function toastRank(n) {
    if (isWarning(n)) return 2;
    if (n.type !== 'error') return 0;
    const warning = notifications.find(isWarning);
    return warning && warning.seen < TOAST.settled ? 1 : 3;
}

// Move the messages' clocks on and choose those to show
function updateToasts() {
    const now = performance.now();
    const passed = toastFrame === null ? 0 : min(now - toastFrame, 1000);
    toastFrame = now;
    for (let n of notifications) {
        if (toastsShown.includes(n)) n.seen += passed;
        else if (toastsShown.length) n.waited += passed;
    }
    notifications = notifications.filter(n => n.seen < n.life && n.waited < n.wait && (!n.plant || plants.includes(n.plant)));
    toastsShown = [...notifications].sort((a, b) => toastRank(b) - toastRank(a)).slice(0, toastZone ? toastZone.max : 0);
    return toastsShown;
}

document.addEventListener('visibilitychange', () => { toastFrame = null; });

function displayNotifications() {
    notificationBounds = [];
    if (modal) { // Behind a dialog they hold, as the game does
        toastFrame = null;
        if (!toastZone) return;
    }

    const m = metrics();
    updateToasts().forEach((notif, shown) => {
        const left = notif.life - notif.seen;
        notif.alpha = 255 * min(1, left / TOAST.fade);

        const edge = notif.type === 'success' ? UI.sage : notif.type === 'error' ? UI.warn : UI.brass;
        let box = {
            x: toastZone.x,
            y: toastZone.y + shown * (toastZone.h + 5),
            w: toastZone.w,
            h: toastZone.h
        };

        push();
        fill(...UI.walnut, notif.alpha);
        stroke(...edge, notif.alpha);
        strokeWeight(2);
        rect(box.x, box.y, box.w, box.h, 8);
        noStroke();
        drawingContext.globalAlpha = notif.alpha / 255;
        drawGrain(box.x + 1, box.y + 1, box.w - 2, box.h - 2, 7, 'walnut');
        drawingContext.globalAlpha = 1;
        fill(...UI.ink, notif.alpha);
        textAlign(RIGHT, CENTER);
        textSize(14 * m.k);
        drawWords('[cross]', box.x + box.w - 6, box.y + box.h / 2);
        textFont(UI_FONT);
        textAlign(LEFT, CENTER);
        const medal = ACHIEVEMENTS.find(a => a.id === notif.achievement);
        // Without a strain or a medal, what it is about: its own icon, or one for its kind
        const [, icon, words] = /^(?:\[([a-z]+)\] )?(.*)$/s.exec(notif.message);
        const shownIcon = icon || { success: 'done', error: 'warning', warning: 'warning' }[notif.type] || 'info';
        const badge = notif.strain || medal ? box.h - 4 : min(box.h - 10, 20 * m.k);
        {
            drawingContext.globalAlpha = notif.alpha / 255;
            if (medal) drawAchievementIcon(medal, box.x + 5 + badge / 2, box.y + box.h / 2, badge);
            else if (notif.strain) drawStrainBadge(notif.strain, box.x + 5 + badge / 2, box.y + box.h / 2, badge);
            else drawMenuIcon(shownIcon, box.x + 7 + badge / 2, box.y + box.h / 2, badge, edge);
            drawingContext.globalAlpha = 1;
            fill(...UI.ink, notif.alpha);
        }
        fitParagraph(notif.strain || medal ? notif.message : words, { x: box.x + 10 + badge, y: box.y + 3, w: box.w - 24 - 14 * m.k - badge, h: box.h - 6 }, 13 * m.k, 9, LEFT);
        pop();

        // To be tapped until it starts to fade, even if the next frame is late
        if (left > TOAST.fade) notificationBounds.push({ ...box, notif, until: performance.now() + left - TOAST.fade });
    });
}

// === P5.JS SETUP ===
function setup() {
    const size = viewportSize();
    let canvas = createCanvas(size.w, size.h);
    canvas.parent('game-container');
    textFont('Arial');

    setupInput(canvas.elt);

    // Browser chrome, rotation and split view all end up resizing the container
    if (window.ResizeObserver) {
        new ResizeObserver(syncViewport).observe(document.getElementById('game-container'));
    }
    if (window.visualViewport) window.visualViewport.addEventListener('resize', syncViewport);

    document.getElementById('bootStatus').remove();
    restoreAudioSettings(readSave());
    loadAudio();
    loadClips();
    loadFonts();
    loadPlantFx();
    loadStrainArt();
    // The intro may have finished first. p5 keeps the canvas hidden, so unfocusable, until setup returns.
    setTimeout(() => {
        if (introDone) focusCanvas();
    }, 0);
}

// Added from here, not index.html: a slow font server would hold back the load event p5 waits for
// Declared in styles.css and served from assets/fonts. Text drawn on a canvas does not reliably
// make a browser fetch a font, so ask for them here.
function loadFonts() {
    if (!document.fonts) return;
    for (let font of ['16px Caprasimo', '600 16px Figtree', '800 16px Figtree']) {
        document.fonts.load(font).catch(() => console.log('Font unavailable:', font));
    }
}

// The game moves in ticks, 60 a second, however often the screen is drawn. Phones draw 30 times a
// second to save power, and some screens do not divide into 60.
const TICK_MS = 1000 / 60;
const MAX_TICKS = 6; // Below 10 frames a second the game slows down rather than jumping ahead
let frameTicks = 1; // How many this frame stands for
let tickDebt = 0; // Milliseconds not yet played

function countTicks() {
    tickDebt = min(tickDebt + max(0, deltaTime || 0), TICK_MS * MAX_TICKS);
    frameTicks = floor(tickDebt / TICK_MS);
    tickDebt -= frameTicks * TICK_MS;
}

// p5 stops for good if a frame throws, so none may. One bad frame passes unseen. If they keep
// coming, the run is saved and a message offers a fresh start; it goes away if drawing recovers.
const TROUBLE_FRAMES = 30;
let badFrames = 0;

function draw() {
    const styles = window.p5.instance._styles.length;
    const began = performance.now();
    try {
        drawFrame();
        fxLoad.work += (performance.now() - began - fxLoad.work) * 0.05;
        if (badFrames >= TROUBLE_FRAMES) document.getElementById('trouble').hidden = true;
        badFrames = 0;
    } catch (e) {
        while (window.p5.instance._styles.length > styles) pop(); // Whatever the frame left pushed
        badFrames++;
        if (badFrames === 1) console.error('Frame failed:', e);
        if (badFrames !== TROUBLE_FRAMES) return;
        try {
            flushRun();
        } catch (e) { /* The last save is still there */ }
        document.getElementById('trouble').hidden = false;
        document.getElementById('reload').focus();
    }
}

function drawFrame() {
    background(20, 40, 30);

    countTicks();
    if (sceneExit) frameTicks = 0; // Time waits for the curtain
    // Only update game time if not paused
    if (!gamePaused && !modal && gameState !== 'scene') {
        if (PLAY_STATES.includes(gameState)) progressSaved = false;
        for (let i = 0; i < frameTicks; i++) {
            advanceClock();
            dayNightCycle += TWO_PI / SKY_LAP_TICKS;

            // Update weather system
            if (growLocation === 'outdoor' && PLAY_STATES.includes(gameState)) {
                updateWeather();
                updateMishaps();
                updateLadybug();
                updateMeteor();
            }
        }
    }

    updateStory();
    updateTrim();
    updateDawn();
    updateContracts();
    updateCues();
    updateSceneSounds();
    updateAmbience();
    updateMusic();

    // Route to different screens
    if (gameState === 'titleScreen') {
        drawTitleScreen();
    } else if (gameState === 'modeSelect') {
        drawModeSelect();
    } else if (gameState === 'scene') {
        drawSceneScreen();
    } else if (gameState === 'story') {
        drawStoryScreen();
    } else if (gameState === 'strainSelect') {
        drawStrainSelect();
    } else if (gameState === 'locationSelect') {
        drawLocationSelect();
    } else if (gameState === 'growing') {
        drawGrowingScreen();
    } else if (gameState === 'shop') {
        drawShop();
    } else if (gameState === 'paused') {
        drawPauseMenu();
    } else if (gameState === 'trim') {
        drawTrimScreen();
    } else if (gameState === 'photo') {
        drawPhotoView();
    } else if (gameState === 'settings') {
        drawSettingsMenu();
    } else if (gameState === 'saveData') {
        drawSaveDataScreen();
    } else if (gameState === 'achievements') {
        drawAchievementsScreen();
    } else if (gameState === 'strainList') {
        drawStrainListMenu();
    } else if (gameState === 'hybridization') {
        drawHybridizationScreen();
    } else if (gameState === 'seedSelect') {
        drawSeedSelectScreen();
    }

    if (gameState !== 'scene' && !sceneExit) displayNotifications(); // They wait

    // Display buttons
    markStoryTarget();
    for (let btn of buttons) {
        if (!modal) btn.checkHover(pointer.x, pointer.y);
        btn.display();
    }
    if (modal) notificationBounds = [];
    drawModal();
    drawFocusRing();
    if (gameState === 'titleScreen') drawTitleFade();
    drawSceneExit();
    drawTransition();
    targetsReady();
}

// === SCREEN CHANGES ===
// The new screen is drawn in the very next frame and can be used at once. A major change also
// lifts out of a light shade. It is one rectangle: copying the old screen would cost a whole
// canvas on a phone, and would keep the player looking at what they have already left.
const FADE_MS = 100;
let fadeLeft = 0;

function beginTransition(from) {
    // Pausing and resuming already shade or clear the field themselves
    const pausing = [from, gameState].every(state => ['growing', 'paused', 'photo'].includes(state));
    fadeLeft = reducedMotion.matches || pausing || from === 'scene' || gameState === 'scene' ? 0 : FADE_MS; // A scene has its own way in and out
}

function drawTransition() {
    if (fadeLeft <= 0) return;
    if (reducedMotion.matches) {
        fadeLeft = 0;
        return;
    }
    push();
    noStroke();
    fill(...UI.bg, 110 * fadeLeft / FADE_MS);
    rect(0, 0, width, height);
    pop();
    fadeLeft -= min(deltaTime, 50);
}

// === REPEATED PRESSES ===
// The second tap of a double tap must not land on whatever has just appeared under the finger, nor
// buy or sell again. Only that spot, or that key, is held off. Everything else works at once.
const REPEAT_MS = 300; // Presses closer together than this are repeats
const REPEAT_REACH = 40; // As are taps this close together
const REPEAT_LIMIT_MS = 900; // However long someone keeps tapping, the spot works again after this
const ONE_AT_A_TIME = /^(buy|slot|parent)-\d+$|^seed-|^harvest$|^(story|scene)-(next|push|agree)$/; // Ids of controls that spend or use something up
const LAYOUT_CHANGES = /^(sell|part)-\d+$|^sale-commit$|^escape$|^retry$/; // These put other controls under the finger
let repeatGuard = null; // { x, y, reach } or { key } or { all }, with until and limit

// by: the press that was just accepted. limit: how long repeats can go on stretching the guard.
function guardRepeats(by, limit = REPEAT_MS) {
    const now = performance.now();
    repeatGuard = { ...by, until: now + REPEAT_MS, limit: now + limit };
}

function isRepeat(by) {
    const g = repeatGuard, now = performance.now();
    if (!g || now >= g.until) return false;
    if (g.key && by.key && by.key !== g.key) { // Moving on to another control ends it
        repeatGuard = null;
        return false;
    }
    const same = g.all || (by.key ? by.key === g.key
        : g.x !== undefined && dist(by.x, by.y, g.x, g.y) <= (g.reach || REPEAT_REACH));
    if (same) g.until = min(now + REPEAT_MS, g.limit);
    return same;
}

// === MODAL ===
// For a decision with a cost. Anything routine is a toast. While one is open the clock holds, the
// screen behind is drawn but its controls are not in buttons, and so nothing there can be reached.
let modal = null; // { title, text, rows, paper: an order or a letter, confirm: or none when there is only something to read, danger, run, cue, focusAfter, opener, age }

// rows: [label, value] pairs. run: what Confirm does. focusAfter: where the keyboard goes after
// confirming, if the control that opened the modal will no longer be usable.
function openModal(options) {
    playButtonSFX();
    modal = { rows: [], danger: false, cue: 'confirm', ...options, opener: pressed.id, age: 0 };
    focusId = 'modal-cancel'; // The safe choice
    focusState = gameState;
}

// cue: 'close' for Cancel, 'confirm' for going ahead
function closeModal(focus, cue) {
    focusId = focus;
    focusState = gameState;
    modal = null;
    playButtonSFX(cue);
}

function drawModal() {
    if (!modal) return;
    const m = metrics();
    modal.age = reducedMotion.matches ? 1 : min(1, modal.age + min(deltaTime, 50) / 120);
    const maxW = min(440 * m.k, width - m.pad * 2);
    const inset = m.pad * 1.25;
    const inner = maxW - inset * 2;
    const titleH = 32 * m.k;
    const size = 15 * m.k;
    const rowH = 25 * m.k;
    const btnH = m.btn + 4;

    push();
    drawingContext.globalAlpha = modal.age;
    noStroke();
    fill(...UI.bg, 190);
    rect(0, 0, width, height);
    if (modal.story) {
        drawStoryDialog();
        for (let btn of buttons) {
            btn.checkHover(pointer.x, pointer.y);
            btn.display();
        }
        pop();
        return;
    }

    // As tall as its words need, up to the window
    textFont(UI_FONT);
    textStyle(NORMAL);
    textSize(size);
    const textH = ceil(textWidth(modal.text) * 1.12 / inner) * size * 1.25 + 4;
    const paper = !!modal.paper; // An order is written on kraft paper, anything else on dark board
    const area = drawPanel(maxW, titleH + textH + rowH * modal.rows.length + btnH + m.gap * 3 + inset * 2, paper ? 'kraft' : 'board');
    const btnY = area.y + area.h - btnH;
    (paper ? onPaper : draw => draw())(() => {
        textFont(TITLE_FONT);
        fill(...UI.ink);
        textAlign(CENTER, CENTER);
        const badge = modal.strain ? titleH : 0;
        fitText(modal.title, area.x + (area.w + badge) / 2, area.y + titleH / 2, area.w - badge * 1.2, 27 * m.k, 12);
        if (badge) drawStrainBadge(modal.strain, area.x + badge / 2, area.y + titleH / 2, badge);

        const top = area.y + titleH + m.gap;
        const free = btnY - m.gap - top;
        const rows = min(rowH, free * 0.6 / max(1, modal.rows.length));
        textFont(UI_FONT);
        fill(...UI.ink);
        fitParagraph(modal.text, { x: area.x, y: top, w: area.w, h: free - rows * modal.rows.length }, size, 10);
        modal.rows.forEach(([name, value], i) => {
            const y = btnY - m.gap - rows * (modal.rows.length - i - 0.5);
            fill(...UI.edge);
            rect(area.x, y - rows / 2, area.w, 1);
            drawStat(name, value, area.x, y, area.w, min(size, rows * 0.7));
        });
    });

    const w = (area.w - m.gap) / 2;
    const { opener, run, focusAfter, cue } = modal;
    buttons = [new Button(modal.confirm ? area.x : area.x + (area.w - w) / 2, btnY, w, btnH, modal.cancel || '[cross] Cancel', () => closeModal(opener, 'close'), 'quiet', 'modal-cancel')];
    if (modal.confirm) buttons.push(new Button(area.x + w + m.gap, btnY, w, btnH, modal.confirm, () => {
        closeModal(focusAfter || opener, cue);
        run();
    }, modal.danger ? 'danger' : 'primary', 'modal-confirm'));
    for (let btn of buttons) {
        btn.checkHover(pointer.x, pointer.y);
        btn.display();
    }
    pop();
}

// === TITLE SCREEN ===
let menuArt = null; // Farm backdrop; stays null until loaded, and the layout never depends on it
let menuFocusX = 0.5; // How far across the art its hero plant stands
let menuArtAlpha = 0;
let titleArt = null; // The same farm with its shaded side lifted, for the title screen
let plainDawnShown = false; // Only then does the art need to fade in
let hazeArt = null;
let titleSavedPlayer = null; // Whose unlocks are shown when the strain list is opened from the title

function loadMenuArt(menu) {
    const img = new Image();
    img.onload = () => {
        menuFocusX = menu.focusX;
        menuArt = img;
        titleArtwork(); // Ready before the title is first seen
    };
    img.src = STRAIN_ART_ROOT + menu.backdrop;
}

// The art is drawn dim on the side away from the sun. Brightened once, here, so that the title
// shows clear sky and field rows while the darker menu backdrop still uses the art as it is.
function titleArtwork() {
    if (titleArt) return titleArt;
    const { width: w, height: h } = menuArt;
    titleArt = document.createElement('canvas');
    titleArt.width = w;
    titleArt.height = h;
    const ctx = titleArt.getContext('2d');
    ctx.drawImage(menuArt, 0, 0);
    // Screened with itself: middle tones rise, black stays black and the sun does not burn out
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.6;
    ctx.drawImage(menuArt, 0, 0);
    // Then daylight from the left, where the art is darkest
    ctx.globalCompositeOperation = 'color-dodge';
    ctx.globalAlpha = 1;
    const light = ctx.createLinearGradient(0, 0, w * 0.5, 0);
    light.addColorStop(0, 'rgb(108, 104, 100)');
    light.addColorStop(1, 'rgb(0, 0, 0)');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, w, h);
    return titleArt;
}

// A soft oval of shade behind one block of text or buttons, clear of the rest of the scene
function softShade(box, alpha) {
    const ctx = drawingContext;
    ctx.save();
    ctx.translate(box.x + box.w / 2, box.y + box.h / 2);
    ctx.scale(box.w * 0.68, box.h * 0.8);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (let [at, share] of [[0, 1], [0.45, 0.85], [0.75, 0.35], [1, 0]]) g.addColorStop(at, `rgba(3, 14, 9, ${alpha * share})`);
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
}

// Where the art goes to cover the window, with its hero plant as near to atX as the edges allow
function menuArtBox(atX) {
    const s = max(width / menuArt.width, height / menuArt.height);
    const w = menuArt.width * s, h = menuArt.height * s;
    return { x: constrain(width * atX - w * menuFocusX, width - w, 0), y: (height - h) / 2, w, h };
}

// The farm behind the menus, held still and darkened so that cards and text stand out
function drawMenuBackdrop() {
    background(...UI.bg);
    if (!menuArt) return;
    const box = menuArtBox(menuFocusX);
    drawingContext.drawImage(menuArt, box.x, box.y, box.w, box.h);
    drawingContext.fillStyle = rgbCss(UI.bg, 0.84);
    drawingContext.fillRect(0, 0, width, height);
}

// A strip of soft haze that repeats end to end, painted once
function hazeSprite() {
    if (hazeArt) return hazeArt;
    hazeArt = document.createElement('canvas');
    hazeArt.width = 512;
    hazeArt.height = 64;
    const ctx = hazeArt.getContext('2d');
    for (let i = 0; i < 14; i++) {
        const x = (i + fxNoise(5, i)) / 14 * 512, y = 32 + (fxNoise(6, i) - 0.5) * 16;
        const rx = 50 + 70 * fxNoise(7, i), ry = 10 + 8 * fxNoise(8, i);
        for (let wrap of [-512, 0, 512]) {
            ctx.setTransform(rx, 0, 0, ry, x + wrap, y);
            const puff = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
            puff.addColorStop(0, 'rgba(255, 226, 184, 0.4)');
            puff.addColorStop(0.5, 'rgba(255, 226, 184, 0.16)');
            puff.addColorStop(1, 'rgba(255, 226, 184, 0)');
            ctx.fillStyle = puff;
            ctx.fillRect(-1, -1, 2, 2);
        }
    }
    return hazeArt;
}

// A plain dawn: all there is until (or unless) the art arrives
function drawPlainDawn(m) {
    const ctx = drawingContext;
    const horizon = height * 0.6, sunX = width * (m.portrait ? 0.72 : 0.85);
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#6f9aa8');
    sky.addColorStop(0.6, '#d9ab78');
    sky.addColorStop(1, '#ffc873');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.arc(sunX, horizon - height * 0.1, height * 0.05, 0, TWO_PI);
    ctx.fill();
    for (let [lift, color] of [[0.05, '#8d9a62'], [0, '#3f6b3a']]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, height);
        ctx.lineTo(0, horizon - height * lift);
        ctx.bezierCurveTo(width * 0.3, horizon - height * (lift + 0.09), width * 0.6, horizon + height * 0.06, width, horizon - height * lift);
        ctx.lineTo(width, height);
        ctx.fill();
    }
    const size = height * (m.portrait ? 0.3 : 0.6);
    drawMiniPlant(width * (m.portrait ? 0.5 : 0.69), height * (m.portrait ? 0.66 : 0.84), size / 60, [90, 190, 90]);
}

function drawTitleBackdrop(m) {
    const ctx = drawingContext;
    const still = reducedMotion.matches;
    const step = min(deltaTime, 100);
    ctx.save();

    // Art that is ready in time is there in full from the first frame
    if (menuArt) menuArtAlpha = still || !plainDawnShown ? 1 : min(1, menuArtAlpha + step / 250);
    if (menuArtAlpha < 1) {
        drawPlainDawn(m);
        plainDawnShown = true;
    }

    if (menuArt) {
        const { x, y, w, h } = menuArtBox(m.portrait ? 0.5 : 0.67);
        ctx.globalAlpha = menuArtAlpha;
        ctx.drawImage(titleArtwork(), x, y, w, h);

        // Haze over the hills, the far rows and the field: [height, thickness, strength, seconds to cross]
        const haze = hazeSprite();
        for (let [i, [at, thick, alpha, period]] of [[0.47, 0.1, 0.5, 150], [0.56, 0.13, 0.36, 110], [0.74, 0.2, 0.2, 80]].entries()) {
            const shift = ((still ? 0 : millis() / 1000 / period) + i * 0.37) % 1;
            ctx.globalAlpha = menuArtAlpha * alpha;
            // Whole pixels, so that the two copies meet without a seam
            const span = ceil(w), left = floor(x + shift * w);
            for (let copy of [left - span, left]) ctx.drawImage(haze, copy, y + (at - thick / 2) * h, span, thick * h);
        }
    }
    ctx.restore();
}

// The name in gold with a deep green edge, as on the title card: two lines set to one width, then
// the subtitle between rules. sits: where it goes in any spare height, 0 top to 1 bottom.
const WORDMARK = ['CANNA', 'CULTIVATOR'];

function drawWordmark(box, sits) {
    const ctx = drawingContext;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';

    // Measured by the ink, so both lines meet the same two edges
    const lines = WORDMARK.map(word => {
        ctx.font = `100px ${TITLE_FONT}`;
        const ink = ctx.measureText(word);
        return { word, left: ink.actualBoundingBoxLeft / 100, wide: (ink.actualBoundingBoxLeft + ink.actualBoundingBoxRight) / 100,
            tall: ink.actualBoundingBoxAscent / 100, low: ink.actualBoundingBoxDescent / 100 };
    });
    const edge = 0.016, drop = 0.018; // Green outline and depth, as shares of the width
    const gap = 0.055, sub = 0.115;
    const shares = lines.reduce((sum, line) => sum + (line.tall + line.low) / line.wide, 0) + gap + sub + edge * 2 + drop;
    const full = min(box.w, box.h / shares);
    const w = full * (1 - edge * 2);
    const x = box.x + (sits === 0 ? (box.w - w) / 2 : full * edge);
    let y = box.y + (box.h - full * shares) * sits + full * edge;
    softShade({ x: x - full * edge, y: y - full * edge, w: full, h: full * shares }, 0.6);

    for (let line of lines) {
        const size = w / line.wide;
        const tall = line.tall * size;
        const at = [line.word, x + line.left * size, y + tall];
        ctx.font = `${size}px ${TITLE_FONT}`;
        ctx.strokeStyle = ctx.fillStyle = '#0b2a19';
        ctx.lineWidth = full * edge * 2;
        const steps = ceil(full * drop);
        for (let i = steps; i >= 0; i -= 2) ctx.strokeText(at[0], at[1], at[2] + i);
        const gold = ctx.createLinearGradient(0, y, 0, y + tall);
        gold.addColorStop(0, '#fff3c4');
        gold.addColorStop(0.45, '#ffd25e');
        gold.addColorStop(1, '#ee9a2e');
        ctx.fillStyle = gold;
        ctx.fillText(...at);
        y += tall + line.low * size + full * gap;
    }

    // Subtitle, with rules out to the edges of the name
    y += full * (drop + sub * 0.36);
    ctx.font = `600 100px ${UI_FONT}`;
    const words = 'Cannabis Cultivation Simulator';
    const size = max(10, min(full * 0.052, 24));
    const wordsW = ctx.measureText(words).width * size / 100;
    ctx.font = `600 ${size}px ${UI_FONT}`;
    ctx.textBaseline = 'middle';
    softShade({ x, y: y - size * 1.1, w, h: size * 2.2 }, 0.65); // The pale horizon comes close behind it
    ctx.shadowColor = 'rgba(3, 14, 9, 0.95)';
    ctx.shadowBlur = size * 0.6 * pixelDensity();
    for (let pass = 0; pass < 2; pass++) {
        ctx.fillStyle = rgbCss(UI.ink);
        ctx.fillText(words, x + (w - wordsW) / 2, y);
    }
    const rule = (w - wordsW) / 2 - size * 0.7;
    if (rule > size * 0.5) {
        ctx.fillStyle = rgbCss(UI.brass);
        for (let left of [x, x + w - rule]) ctx.fillRect(left, y - 1, rule, max(1.5, size * 0.09));
    }
    ctx.restore();
}

function drawTitleScreen() {
    push();
    const m = metrics();
    drawTitleBackdrop(m);

    // The main action has the top row to itself: Continue with a save, otherwise New Game
    const newGame = { id: 'new', label: 'New game', action: () => {
        playButtonSFX();
        gameState = 'modeSelect';
    } };
    const saved = { id: 'continue', label: 'Continue', note: saveSlot().summary, look: 'primary', action: () => {
        playButtonSFX();
        loadGame();
    } };
    const rows = hasSavedGame() ? [[saved], [newGame]] : [[{ ...newGame, look: 'primary' }]];
    const kept = keptRun();
    if (kept) { // From before an update. It comes first, and the rest shares a row to leave room.
        const summary = gameSummary(kept.player.money, kept.gameTime, kept.plants.length);
        rows.splice(0, rows.length, [{ id: 'resume', label: 'Resume game', note: `${summary} • Not saved`, look: 'primary', action: () => {
            playButtonSFX();
            resumeKeptRun();
        } }], hasSavedGame() ? [{ ...saved, look: 'secondary' }, newGame] : [newGame]);
    }
    if (['damaged', 'newer'].includes(saveSlot().status)) {
        rows.push([{ id: 'recover', label: 'Check saved game', note: saveSlot().summary, look: 'secondary', action: () => openSaveData('titleScreen') }]);
    }
    rows.push([{ id: 'strains', label: '[journal] Journal', look: 'quiet', action: () => {
        playButtonSFX();
        const save = readSave();
        titleSavedPlayer = save && save.player;
        previousGameState = 'titleScreen';
        gameState = 'strainList';
    } }, { id: 'achievements', label: '[achievements] Achievements', look: 'quiet', action: () => openAchievements('titleScreen') },
    { id: 'settings', label: '[settings] Settings', look: 'quiet', action: () => {
        playButtonSFX();
        previousGameState = 'titleScreen';
        gameState = 'settings';
    } }, ...(app.update ? [{ id: 'update', label: '[update] Update', look: 'secondary', action: () => requestUpdate() }]
        : installWay() ? [{ id: 'install', label: '[install] Install', look: 'quiet', action: requestInstall }] : [])]);

    // Text and buttons share one column: on the left in landscape, centred in portrait
    const edge = m.portrait ? m.pad * 2 : max(m.pad * 2, width * 0.045);
    const colW = m.portrait ? min(width - edge * 2, 420 * m.k) : min(width * 0.46, 420 * m.k);
    const colX = m.portrait ? (width - colW) / 2 : edge;
    const bottom = height - max(m.pad * 1.5, height * 0.05);

    const mainH = m.btn + (m.short ? 8 : 14) * m.k;
    const btnH = m.btn + 4;
    const top = bottom - mainH - (rows.length - 1) * (btnH + m.gap);
    buttons = rows.flatMap((row, r) => {
        // Four small buttons are tight on a phone, so the longest word gets more of the row
        const share = e => row.length > 3 && e.id === 'achievements' ? 1.45 : 1;
        const unit = (colW - m.gap * (row.length - 1)) / row.reduce((sum, e) => sum + share(e), 0);
        let x = colX;
        const y = r === 0 ? top : top + mainH + m.gap + (r - 1) * (btnH + m.gap);
        return row.map(e => {
            const w = unit * share(e);
            const btn = new Button(x, y, w, r === 0 ? mainH : btnH, e.label, e.action, e.look, e.id);
            x += w + m.gap;
            btn.titled = !btn.icon;
            btn.layout = 'stack';
            if (e.note) btn.note = e.note;
            return btn;
        });
    });

    // Notifications: top right in landscape, above the title in portrait
    const toastW = min(340 * m.k, m.portrait ? width - m.pad * 2 : width * 0.44);
    toastZone = { x: m.portrait ? (width - toastW) / 2 : width - toastW - m.pad, y: m.pad, w: toastW, h: 34 * m.k, max: 1 };

    // The name fills the space above the buttons
    const textTop = m.portrait ? toastZone.y + toastZone.h + m.pad : m.pad;
    const box = { x: colX, y: textTop, w: colW, h: top - m.gap * 1.5 - textTop };
    // Light shade only, as the buttons bring their own solid surfaces
    softShade({ x: colX, y: top, w: colW, h: bottom - top }, 0.45);
    drawWordmark(box, m.portrait ? 0 : 0.5);
    pop();
}

// A thin veil of morning light that clears in a quarter of a second, buttons included. The scene
// and the controls can be made out through it from the first frame.
function drawTitleFade() {
    if (fadeAlpha <= 0) return;
    fadeAlpha = reducedMotion.matches ? 0 : fadeAlpha - min(deltaTime, 100);
    push();
    noStroke();
    fill(255, 236, 196, max(0, fadeAlpha) * 0.3);
    rect(0, 0, width, height);
    pop();
}

// === STRAIN SELECTION ===
function drawStrainSelect() {
    push();
    drawMenuBackdrop();
    buttons = [];

    const m = metrics();
    // Always show the 3 starter strains on first selection
    const strains = STARTER_STRAINS;
    const area = drawHeader('Choose your starter', storyPick === 'story' ? 'Earl: “Any of the three will forgive you.”' : 'Pick the strain for your first plant');
    area.h -= m.btn + m.gap;

    const grid = gridLayout(area, strains.length, 155 * m.k, 165 * m.k, 300 * m.k, 400 * m.k);
    const { page, items } = pageOf('starter', strains.length, grid);

    for (let { index, cell } of items) {
        const name = strains[index];
        drawStrainCard(cell, {
            screen: 'starter', name,
            action: { label: '[check] Select', id: 'select-' + name, run: () => selectStrain(name) }
        });
    }

    drawFooter(grid, page, 'starter', { label: '[back] Back', action: () => {
        playButtonSFX('close');
        gameState = 'modeSelect';
    } });
    pop();
}

function selectStrain(strain) {
    playButtonSFX();
    selectedStrain = strain;
    player.inventory.seeds.push({
        strain: strain,
        gender: null // Unknown until planted
    });
    notifications = []; // Clear notifications to prevent overlap
    gameState = 'locationSelect';
}

// === LOCATION SELECTION ===
function drawLocationSelect() {
    push();
    drawMenuBackdrop();
    buttons = [];

    const m = metrics();
    const area = drawHeader('Choose a location', storyPick === 'story' ? 'Earl: “Barn’s steady. The field has opinions.”' : `Growing ${selectedStrain}`);
    area.h -= m.btn + m.gap;
    const options = [
        {
            title: '[indoor] Indoor',
            pros: ['Controlled environment', 'No weather effects', 'Consistent lighting', 'Year-round growing'],
            cons: ['Light upgrades needed', 'Higher electricity cost'],
            button: '[plant] Grow indoor', location: 'indoor'
        },
        {
            title: '[outdoor] Outdoor',
            pros: ['Natural sunlight (free)', 'Larger plants possible', 'No electricity needed', 'Authentic experience'],
            cons: ['Weather dependent', 'More pest problems'],
            button: '[plant] Grow outdoor', location: 'outdoor'
        }
    ];

    // Side by side in landscape, stacked in portrait. Both choices always stay visible.
    const cols = m.portrait ? 1 : 2;
    const rows = 2 / cols;
    const w = min(400 * m.k, (area.w - m.gap * (cols - 1)) / cols);
    const h = min(360 * m.k, (area.h - m.gap * (rows - 1)) / rows);
    const x0 = area.x + (area.w - cols * w - m.gap * (cols - 1)) / 2;
    const y0 = area.y + (area.h - rows * h - m.gap * (rows - 1)) / 2;

    options.forEach((o, i) => {
        const r = { x: x0 + (i % cols) * (w + m.gap), y: y0 + floor(i / cols) * (h + m.gap), w, h };
        const inset = 12 * m.k;
        const btnY = r.y + r.h - m.btn - inset * 0.7;
        drawCard(r);

        const titleH = min(46 * m.k, r.h * 0.18);
        textFont(UI_FONT);
        textStyle(BOLD);
        fill(...UI.ink);
        textAlign(CENTER, CENTER);
        fitText(o.title, r.x + r.w / 2, r.y + titleH / 2 + 3, r.w - inset * 2, min(24 * m.k, titleH * 0.75));

        // One point per line, or two columns when the card is too short for six lines
        textStyle(NORMAL);
        const lines = [...o.pros.map(t => '[check] ' + t), ...o.cons.map(t => '[cross] ' + t)];
        const top = r.y + titleH + 4;
        const free = btnY - top - 6;
        const split = free / lines.length < 13 * m.k ? 2 : 1;
        const perCol = lines.length / split;
        const lineH = min(28 * m.k, free / perCol);
        const colW = (r.w - inset * 2) / split;
        const listY = top + (free - lineH * perCol) / 2;
        textAlign(LEFT, CENTER);
        lines.forEach((line, j) => {
            fill(...(j < o.pros.length ? UI.ink : UI.warn));
            fitText(line, r.x + inset + floor(j / perCol) * colW, listY + lineH * (j % perCol + 0.5),
                colW - (split > 1 ? 6 : 0), min(16 * m.k, lineH * 0.85));
        });

        buttons.push(new Button(r.x + inset, btnY, r.w - inset * 2, m.btn, o.button,
            () => startGrowing(o.location), 'primary', 'grow-' + o.location));
    });

    drawFooter(null, 0, 'location', { label: '[back] Back', action: () => {
        playButtonSFX('close');
        gameState = 'strainSelect';
    } });
    pop();
}

function startGrowing(location) {
    playButtonSFX('confirm');
    player = newPlayer();
    player.achievements = carriedAchievements();
    player.story = newStory(storyPick);
    storyTalk = null;
    plants = [];
    selectedPlant = null;
    runId = newRunId();
    runRevision = 0;
    slotText = saveWarning = null;
    progressSaved = false;
    gameTime = 0;
    dayNightCycle = 0;
    weather = newWeather();
    resetSkyCues();
    growLocation = location;

    // Create first plant (layoutPlants positions it)
    plants.push(new Plant(selectedStrain, location, width / 2, height / 2));

    if (storyPick === 'story') setUpTour();

    gameState = 'growing';
    addNotification(`[plant] Started growing ${selectedStrain} ${location}!`, 'success');
    refreshMarket();
    recordAchievement({ planted: 1 });
    if (hasSavedGame() && !ownsSlot()) addNotification('Your other save is safe. Use Save game to keep this one instead.', 'info');
}

// Go on with the same run in the other place. Everything the player owns comes along; plants cannot,
// so the trays must be empty.
function requestMove() {
    if (plants.length) {
        addNotification(`Empty every tray first: ${plants.length} plant${plants.length > 1 ? 's' : ''} left to harvest`, 'error');
        return;
    }
    const to = growLocation === 'indoor' ? 'outdoor' : 'indoor';
    const { seeds } = player.inventory;
    openModal({
        title: `Move ${to}s?`,
        text: `Your cash, supplies, seeds, harvest and strains come with you. ${to === 'indoor' ? 'Weather cannot reach plants indoors.' : 'Outdoors, plants face the weather.'}`,
        rows: [['Cash', `$${player.money.toLocaleString('en-US')}`], ['Seeds', `${seeds.length}`], ['Harvest in stock', `${player.harvestedWeed.length}`],
            ...(to === 'outdoor' && player.inventory.reservoir ? [['Stays in the barn', `${floor(player.inventory.tank)} water in the reservoir`]] : [])],
        confirm: `[${to}] Move ${to}s`, run: () => moveTo(to), focusAfter: 'escape'
    });
}

function moveTo(location) {
    if (plants.length || location === growLocation) return;
    growLocation = location;
    weather = newWeather(); // What was happening outdoors stays there
    resetSkyCues();
    selectedPlant = null;
    clearLab();
    gamePaused = false;
    gameState = 'growing';
    addNotification(`Now growing ${location}s. Plant a seed to begin!`, 'success');
    recordAchievement(); // Saves the run
}

// === GROWING SCREEN ===
let selectedPlant = null;

// === GROWING SCREEN HELPERS ===
// View-only state: none of it is saved or used by the simulation
let plantTab = 'status'; // What a small plant panel shows: 'status' or 'stats'
let carePage = 0;
let plantChange = null; // { plant, id, before, after, until }: what the last care action did
let shownMoney = null;
let moneyChange = { amount: 0, until: 0 };
const WEATHER_LABELS = { clear: '[sun] Clear', cloudy: '[cloud] Cloudy', rainy: '[rain] Rain', frost: '[frost] Frost' };
const CARE_NAMES = { water: 'Water', nitrogen: 'Nitrogen', phosphorus: 'Phosphorus', potassium: 'Potassium', pesticide: 'Pests', warm: 'Frost damage' };

function showChange(plant, id, before, after) {
    plantChange = { plant, id, before, after, until: millis() + 1800 };
    if (id === 'pesticide') sprays.set(plant, { before, after, at: millis() });
}

function recentChange(plant) {
    return plantChange && plantChange.plant === plant && millis() < plantChange.until ? plantChange : null;
}

// How far through its life a plant is, up to harvest
function plantProgress(plant) {
    const total = 3000 + strainDatabase[plant.strain].flowering * 3;
    return min(plant.stage === 'harvest' ? 100 : 99, floor(plant.age / total * 100));
}

// How far each stat is from where it should be, by care action: over 1 is urgent, over SOON is worth
// watching. The limits match the tags shown on the plant.
const SOON = 0.8;
function plantLack(plant) {
    const n = plant.nutrients;
    return {
        water: (100 - plant.water) / 80,
        nitrogen: (100 - n.nitrogen) / 70, phosphorus: (100 - n.phosphorus) / 70, potassium: (100 - n.potassium) / 70,
        pesticide: plant.pests / 40,
        warm: plant.location === 'outdoor' ? plant.frostDamage / FROST.warnDamage : 0
    };
}

// The one thing a plant needs most: { action, title, detail, level: 'ready' | 'urgent' | 'soon' | 'fine' }
function plantNeed(plant) {
    if (plant.stage === 'harvest') {
        return { action: 'harvest', level: 'ready', title: 'Harvest now',
            detail: plant.gender === 'female' ? `${plant.yield}g, ${floor(plant.health)}% quality` : 'Gives seeds' };
    }
    const n = plant.nutrients;
    const lack = plantLack(plant);
    const pestWord = plant.pests > 0 ? pestBand(plant.pests).name : 'No';
    // cost is the health lost, as calculateHealth() weighs it: it ranks the urgent ones.
    const wants = [
        { action: 'water', title: 'Needs water', soon: 'Water soon', detail: `Water ${floor(plant.water)}%`, lack: lack.water, cost: 100 - plant.water },
        { action: 'pesticide', title: `${pestWord} pests`, soon: `${pestWord} pests`, detail: `${pestPercent(plant.pests)}, spray ${lack.pesticide > 1 ? 'now' : 'soon'}`, brief: pestPercent(plant.pests), lack: lack.pesticide, cost: plant.pests },
        ...[['nitrogen', 'N'], ['phosphorus', 'P'], ['potassium', 'K']].map(([name, letter]) => ({
            action: name, title: `Needs feed ${letter}`, soon: `Feed ${letter} soon`, detail: `${CARE_NAMES[name]} ${floor(n[name])}%`, lack: lack[name], cost: (100 - n[name]) / 3
        }))
    ];
    if (plant.location === 'outdoor') {
        wants.push({ action: 'warm', title: 'Warm it up', soon: 'Frost is biting', detail: `Frost damage ${floor(plant.frostDamage)}%`, lack: lack.warm, cost: plant.frostDamage });
    }
    const urgent = wants.filter(w => w.lack > 1);
    const worst = urgent.length ? urgent.reduce((a, b) => b.cost > a.cost ? b : a) : wants.reduce((a, b) => b.lack > a.lack ? b : a);
    if (urgent.length) return { ...worst, level: 'urgent' };
    if (worst.lack > SOON) return { ...worst, title: worst.soon, level: 'soon' };
    if (plant.pests > 0) return { action: null, icon: 'pests', level: 'fine', title: `${pestWord} pests`, detail: `${pestPercent(plant.pests)}, no rush`, brief: pestPercent(plant.pests) };
    return { action: null, level: 'fine', title: 'Doing fine', detail: 'Nothing needed now' };
}

// Where the parts of the plant panel go. Small panels swap status for details with a button.
function plantPanel(r) {
    const m = metrics();
    const inset = 8 * m.k;
    const gap = 6 * m.k;
    const inner = { x: r.x + inset, y: r.y + inset, w: r.w - inset * 2, h: r.h - inset * 2 };
    const compact = m.portrait || r.h < 200 * m.k;
    const full = !compact && r.h >= 280 * m.k;
    const low = !compact && r.h < 225 * m.k; // A phone on its side: the heading makes room for the stats
    const tabW = 58 * m.k;
    const toggle = full ? null : compact ? { x: inner.x + inner.w - tabW, y: inner.y, w: tabW, h: m.btn }
        : { x: inner.x, y: inner.y + inner.h - m.btn, w: inner.w, h: m.btn };
    const head = { x: inner.x, y: inner.y, w: inner.w - (compact ? tabW + gap : 0), h: (compact ? 44 : low ? 42 : 50) * m.k };
    const top = head.y + head.h + (compact || low ? 4 * m.k : gap);
    const bottom = toggle && !compact ? toggle.y - gap : inner.y + inner.h;
    return { compact, full, toggle, head, body: { x: inner.x, y: top, w: inner.w, h: bottom - top } };
}

// Care on the left and management on the right, or one above the other in portrait
function controlGroups(g) {
    const m = metrics();
    const gap = m.portrait || m.short ? 5 : 6 * m.k;
    const w = min(width - m.pad * 2 - 4, 1100 * m.k);
    const x = (width - w) / 2;
    const y = g.controlsY + m.pad;
    if (g.controlRows === 2) {
        return { gap, care: { x, y, w, h: m.btn }, manage: { x, y: y + m.btn + m.pad, w, h: m.btn } };
    }
    const between = 20 * m.k;
    const careW = (w - between) * (growLocation === 'outdoor' || player.inventory.reservoir ? 0.62 : 0.59);
    return { gap, care: { x, y, w: careW, h: m.btn }, manage: { x: x + careW + between, y, w: w - careW - between, h: m.btn } };
}

// A named value in the top bar
function drawHudTile(r, name, value, tint, edge = null) {
    const m = metrics();
    push();
    fill(...UI.surface);
    if (edge) {
        stroke(...edge);
        strokeWeight(2);
    } else noStroke();
    rect(r.x, r.y, r.w, r.h, 8);
    noStroke();
    drawGrain(r.x, r.y, r.w, r.h, 8, 'spruce');
    textFont(UI_FONT);
    textAlign(CENTER, CENTER);
    textStyle(NORMAL);
    fill(...(edge || UI.soft));
    fitText(name, r.x + r.w / 2, r.y + r.h * 0.27, r.w - 8, 11.5 * m.k);
    textStyle(BOLD);
    fill(...tint);
    fitText(value, r.x + r.w / 2, r.y + r.h * 0.67, r.w - 8, 18 * m.k);
    pop();
}

function drawPlantHealth(plant, r, inline) {
    const m = metrics();
    const value = `${floor(plant.health)}%`;
    const tint = plant.health > 70 ? UI.sage : plant.health > 40 ? UI.brass : UI.warn;
    const bar = inline ? { x: r.x + 48 * m.k, y: r.y + r.h / 2 - 4 * m.k, w: r.w - 88 * m.k, h: 8 * m.k }
        : { x: r.x, y: r.y + r.h - 10 * m.k, w: r.w, h: 9 * m.k };
    const textY = inline ? r.y + r.h / 2 : r.y + (r.h - 10 * m.k) / 2;
    push();
    noStroke();
    textAlign(LEFT, CENTER);
    textStyle(NORMAL);
    fill(...UI.soft);
    fitText('Health', r.x, textY, r.w * 0.5, 13 * m.k);
    textAlign(RIGHT, CENTER);
    textStyle(BOLD);
    fill(...tint);
    fitText(value, r.x + r.w, textY, r.w * 0.4, (inline ? 13 : 16) * m.k);
    fill(...UI.bg);
    rect(bar.x, bar.y, bar.w, bar.h, bar.h / 2);
    fill(...tint);
    if (plant.health >= 1) rect(bar.x, bar.y, max(bar.h, bar.w * plant.health / 100), bar.h, bar.h / 2);
    pop();
}

// The most urgent need, or for a moment what the last action changed
function drawPlantNeed(plant, r) {
    const m = metrics();
    const change = recentChange(plant);
    const need = plantNeed(plant);
    const icon = change ? careIcon(change.id) : need.icon || careIcon(need.action); // The same one as on its button
    let title = change ? CARE_NAMES[change.id] : need.title;
    const detail = !change ? need.detail : change.id !== 'pesticide' ? `${floor(change.before)}% → ${floor(change.after)}%`
        : `${pestPercent(change.before)} → ${pestPercent(change.after)}, ${(pestBand(change.after) || { name: 'cleared' }).name.toLowerCase()}`;
    const urgent = !change && need.level === 'urgent';
    const tint = change || need.level === 'fine' ? UI.sage : urgent ? UI.warn : UI.brass;
    const ink = urgent ? [44, 16, 6] : tint; // Urgent is the only one set dark on light
    const slim = r.h < 36 * m.k;
    push();
    fill(...(urgent ? UI.warn : UI.bg));
    stroke(...tint);
    strokeWeight(change || need.level !== 'fine' ? 2 : 1);
    rect(r.x + 1, r.y, r.w - 2, r.h, 8);
    noStroke();
    textAlign(LEFT, CENTER);
    textStyle(BOLD);

    // The icon has its place first, and the words fit in what is left
    const size = min((slim ? 19 : 30) * m.k, r.h * 0.74);
    const gap = 6 * m.k;
    const room = r.w - 16 - size - gap;
    let titleSize = slim ? min(14 * m.k, r.h * 0.6) : 16 * m.k;
    const detailSize = 13 * m.k;
    if (slim) {
        const both = `${title}${change ? ' ' : ' • '}${detail}`;
        textSize(11);
        // Too much for one readable line: the value is with its stat anyway
        if (change || need.level === 'ready' || wordsWidth(both) <= room) title = both;
        else if (need.brief) title += ` • ${need.brief}`;
    }
    textSize(titleSize);
    const titleW = wordsWidth(title);
    textSize(detailSize);
    const wordsW = min(room, max(titleW, slim ? 0 : wordsWidth(detail)));
    const left = r.x + (r.w - size - gap - wordsW) / 2;
    const x = left + size + gap;
    fill(...ink);
    drawMenuIcon(icon, left + size / 2, r.y + r.h / 2, size);
    fitText(title, x, r.y + r.h * (slim ? 0.5 : 0.32), wordsW + 1, titleSize);
    if (!slim) {
        textStyle(change || urgent ? BOLD : NORMAL);
        fill(...(urgent ? ink : UI.ink));
        fitText(detail, x, r.y + r.h * 0.71, wordsW + 1, detailSize);
    }
    pop();
}

// Secondary measurements, in as many columns as the height calls for
// What a plant lives on, and everything else that is measured. id is the care action that changes it.
function plantStats(plant) {
    const percent = v => `${floor(v)}%`;
    const n = plant.nutrients;
    const vitals = [
        { id: 'water', icon: 'water', name: 'Water', value: percent(plant.water), bar: plant.water, least: 20 },
        { id: 'nitrogen', icon: 'nitrogen', name: 'Feed N', value: percent(n.nitrogen), bar: n.nitrogen, least: 30 },
        { id: 'phosphorus', icon: 'phosphorus', name: 'Feed P', value: percent(n.phosphorus), bar: n.phosphorus, least: 30 },
        { id: 'potassium', icon: 'potassium', name: 'Feed K', value: percent(n.potassium), bar: n.potassium, least: 30 }
    ];
    const others = [
        { icon: 'light', name: 'Light', value: percent(plant.light), low: plant.light < 70 }, // Costs health below this
        { id: 'pesticide', icon: 'pests', name: 'Pests', value: pestPercent(plant.pests), over: true }
    ];
    if (plant.location === 'outdoor') {
        others.push({ icon: 'frost', name: 'Frost', value: `${floor(plant.frostExposure)}/${FROST.minExposure}` },
            { id: 'warm', icon: 'frost', name: 'Damage', value: percent(plant.frostDamage), over: true },
            { icon: 'resist', name: 'Resist', value: percent(frostResistance(plant.strain) * 100) });
    }
    const speed = growthSpeed(plant.strain);
    if (speed > 1) { // Its two traits, wherever it grows
        if (plant.location !== 'outdoor') others.push({ icon: 'resist', name: 'Resist', value: percent(frostResistance(plant.strain) * 100) });
        others.push({ icon: 'next', name: 'Growth', value: `${speed}x` });
    }
    others.push({ icon: 'height', name: 'Height', value: `${floor(plant.height)}cm` }, { icon: 'recent', name: 'Age', value: `${floor(plant.age / 30 / speed)}d` });

    const lack = plantLack(plant);
    const change = recentChange(plant);
    for (let stat of [...vitals, ...others]) {
        const by = lack[stat.id] || 0;
        if (change && change.id === stat.id) {
            const diff = floor(change.after) - floor(change.before);
            stat.level = 'changed';
            stat.word = `${diff < 0 ? '−' : '+'}${abs(diff)}`;
            stat.from = change.before;
        } else if (by > 1) {
            stat.level = 'critical';
            stat.word = 'CRIT';
        } else if (by > SOON || stat.low) {
            stat.level = 'low';
            stat.word = stat.over ? 'HIGH' : 'LOW';
        }
        if (stat.id === 'pesticide' && plant.pests > 0 && stat.level !== 'changed') { // Always in words
            stat.level = stat.level || 'low';
            stat.word = pestBand(plant.pests).name.toUpperCase();
        }
    }
    return { vitals, others };
}

// Stats in a grid: icon, name, a word for its state, value. The icon and the widest state word have
// their places first, so that nothing moves when a state comes and goes; names go if there is no
// room left for them, as the icon and its letter still say which stat it is.
function drawPlantStats(stats, r, cols, boxed = false) {
    const m = metrics();
    const rows = ceil(stats.length / cols);
    const between = (boxed ? 5 : 10) * m.k;
    const gapY = boxed ? 4 * m.k : 0;
    const w = (r.w - between * (cols - 1)) / cols;
    const h = min((boxed ? 28 : 22) * m.k, (r.h - gapY * (rows - 1)) / rows);
    const narrow = w < 100 * m.k;
    const inset = boxed ? 4 * m.k : 0;
    const gap = (narrow ? 3 : 4) * m.k;
    const barH = max(2, round(2.5 * m.k));
    const icon = min((narrow ? 17 : boxed ? 20 : 17) * m.k, h - (boxed ? 4 + barH : 1));
    push();
    textFont(UI_FONT);
    textStyle(BOLD);
    textSize(10); // Widths at size 10 are scaled to the size they are set in
    const room = w - inset * 2 - icon - gap;
    const chipSize = narrow ? 9 * m.k : constrain(h * 0.5, 9, 11 * m.k);
    const chipWords = ['CRIT', 'HIGH', ...(stats.some(stat => stat.id === 'pesticide') ? ['MEDIUM', 'SEVERE'] : [])];
    const chipW = max(...chipWords.map(word => textWidth(word))) / 10 * chipSize + (narrow ? 4 : 6) * m.k;
    const valueW = textWidth('100%') / 10;
    const pairW = max(...stats.map(stat => textWidth(stat.name + stat.value))) / 10;
    const wanted = min((boxed ? 15 : 13) * m.k, h * 0.8);
    // Everything on one line; or names with a state word in their place; or no names at all
    const all = (room - chipW - gap * 2) / pairW;
    const some = (room - gap) / pairW;
    const mode = all >= 11 ? 'all' : !boxed ? 'swap' : 'none';
    const size = max(9, min(wanted, (mode === 'all' ? all : mode === 'swap' ? some : (room - chipW - gap) / valueW) * 0.97));

    stats.forEach((stat, i) => {
        const x = r.x + (i % cols) * (w + between);
        const y = r.y + floor(i / cols) * (h + gapY);
        const mid = y + (boxed && stat.bar !== undefined ? h - barH - 1 : h) / 2;
        const tint = { changed: UI.sage, critical: UI.warn, low: UI.brass }[stat.level];
        if (boxed || tint) {
            const out = boxed ? 0 : 3; // Rows without boxes get one while something is up
            fill(...(stat.level === 'changed' ? [24, 74, 54] : UI.bg));
            if (tint) stroke(...tint);
            else stroke(...UI.edge);
            strokeWeight(stat.level === 'changed' || stat.level === 'critical' ? 2 : 1);
            rect(x - out, y + 0.5, w + out * 2, h - 1, 5);
        }
        noStroke();
        if (boxed && stat.bar !== undefined) { // How full it is, what was just added, and the least it needs
            const track = { x: x + 5, y: y + h - barH - 2, w: w - 10 };
            const until = share => track.w * constrain(share, 0, 100) / 100;
            fill(...UI.edge);
            rect(track.x, track.y, track.w, barH);
            fill(...(tint || UI.sage));
            rect(track.x, track.y, until(stat.bar), barH);
            if (stat.from < stat.bar) {
                fill(...UI.ink);
                rect(track.x + until(stat.from), track.y, until(stat.bar) - until(stat.from), barH);
            }
            fill(...UI.bg);
            rect(track.x + until(stat.least) - 1, track.y, 2, barH);
        }
        drawMenuIcon(stat.icon, x + inset + icon / 2, mid, icon, tint || UI.brass);
        let left = x + inset + icon + gap;
        const right = x + w - inset;
        textAlign(LEFT, CENTER);
        if (mode === 'all' || (mode === 'swap' && !stat.word)) {
            textStyle(NORMAL);
            fill(...UI.soft);
            textSize(size);
            text(stat.name, left, mid);
        }
        textStyle(BOLD);
        textAlign(RIGHT, CENTER);
        fill(...UI.ink);
        fitText(stat.value, right, mid, right - left, size);
        if (!stat.word) return;
        const chipX = mode === 'all' ? right - max(valueW * size, textWidth(stat.value)) - gap - chipW : left;
        const solid = stat.level !== 'low';
        if (solid) fill(...tint);
        else {
            noFill();
            stroke(...tint);
            strokeWeight(1);
        }
        rect(chipX, mid - chipSize * 0.68, chipW, chipSize * 1.36, 3);
        noStroke();
        fill(...(solid ? [20, 20, 12] : tint));
        textAlign(CENTER, CENTER);
        fitText(stat.word, chipX + chipW / 2, mid + 0.5, chipW - 2, chipSize);
    });
    pop();
    return rows * h + gapY * (rows - 1); // The height it took
}

// Regions of the growing screen: HUD on top, controls at the bottom, and between them
// the field, split into a plant area and a reserved plant-details panel.
function growingLayout() {
    const m = metrics();
    if (gameState === 'photo') { // The whole window is the field
        const field = { x: 0, y: 0, w: width, h: height };
        return { hudH: 0, controlsH: 0, controlsY: height, field, plantArea: field };
    }
    const row = m.btn + 6;
    const hudH = row + (m.portrait ? 42 * m.k : 0);
    const pause = { x: width - 56 * m.k - m.pad, y: 3, w: 56 * m.k, h: m.btn };

    // Top bar: cash, day and conditions, then messages up to Pause (on a row of their own in portrait)
    const tileW = m.portrait ? (pause.x - m.pad - m.gap * 3) / 3 : min(150 * m.k, (width - pause.w) * 0.185);
    const tiles = [0, 1, 2].map(i => ({ x: m.pad + i * (tileW + m.gap), y: 3, w: tileW, h: m.btn }));
    const tilesEnd = tiles[2].x + tileW + m.gap;
    const alerts = m.portrait ? { x: m.pad, y: row, w: width - m.pad * 2, h: hudH - row - 5 }
        : { x: tilesEnd, y: 3, w: min(440 * m.k, pause.x - m.gap - tilesEnd), h: m.btn };

    const controlRows = m.portrait ? 2 : 1;
    const controlsH = controlRows * m.btn + (controlRows + 1) * m.pad;
    const field = { x: 0, y: hudH, w: width, h: height - hudH - controlsH };

    // The panel's place is kept free even when it is closed, so selecting never moves a plant
    let details, plantArea;
    if (m.portrait) {
        details = { x: m.pad, y: field.y + m.pad, w: width - m.pad * 2, h: min(140 * m.k, field.h * 0.34) };
        const top = details.y + details.h;
        plantArea = { x: 0, y: top, w: width, h: field.y + field.h - top };
    } else {
        const w = constrain(width * 0.3, 190, 330);
        details = { x: width - w - m.pad, y: field.y + m.pad, w, h: min((m.short ? 236 : 300) * m.k, field.h - m.pad * 2) };
        plantArea = { x: 0, y: field.y, w: details.x, h: field.h };
    }
    const story = placeStrip(plantArea);
    return { hudH, tiles, alerts, pause, controlRows, controlsH, controlsY: height - controlsH, field, details, plantArea, story };
}

// Plants are placed by slot on every frame. The x/y kept in saves are only what the
// last window size produced, so any save fits any window.
function layoutPlants(area) {
    const m = metrics();
    const slots = max(trayCount(), plants.length);
    const slotW = area.w / slots;
    const labelH = 44 * m.k;
    const gap = mishapGap();
    const place = (plant, i) => {
        plant.slotW = slotW;
        plant.labelH = labelH;
        plant.viewScale = min(1.3 * m.k, (area.h - labelH - 8) / (plant.height + 46), slotW / (plant.halfWidth() * 2));
        plant.x = area.x + slotW * (i + 0.5);
        plant.y = area.y + area.h - labelH - 26 * plant.viewScale;
    };
    plants.forEach((plant, i) => place(plant, gap && i >= mishapScene.slot ? i + gap : i));
    if (gap) place(mishapScene.plant, mishapScene.slot);
}

function drawGrowingScreen() {
    const g = growingLayout();
    updateSkyCues();

    // Scenery is drawn in field coordinates, its ground meeting the control panel
    push();
    translate(0, g.field.y);
    drawScenery();
    pop();

    // This is also the backdrop of the pause menu, where plants must hold still
    if (!gamePaused && !modal) {
        for (let i = 0; i < frameTicks; i++) {
            for (let plant of plants) plant.update();
            waterBarn();
        }
    }
    updateMishapScene();
    updateMeteorScene();
    showUneaten(() => drawCrops(g));
    if (gameState === 'photo') return; // Only the picture
    drawTrayStrip();
    drawTopUI(g);
    drawPlantDetails(selectedPlant, g.details);
    drawControlPanel(g);
    setupGrowingButtons(g);
    drawStoryStrip(g.story);
    // Messages have the top bar to themselves, clear of plants and controls
    toastZone = { ...g.alerts, max: seasonCardTime > 0 ? 0 : 1 };
    drawSeasonCard(g.alerts);
}

// The plants, what goes on among them, the light on it all, and their labels
function drawCrops(g) {
    layoutPlants(g.plantArea);
    const standing = standingPlants();
    if (growLocation === 'outdoor') drawPlantShadows(g, standing);
    else drawPotShadows();
    // Near weather passes in front of every plant but the selected one
    for (let plant of standing) if (plant !== selectedPlant) plant.display(false);
    if (growLocation === 'outdoor') drawNearWeather(g.field);
    if (plants.includes(selectedPlant)) selectedPlant.display(false);
    drawMishap();
    drawSceneLight(g.field);
    drawMishapLight(g.field);
    drawMeteorLight(g.field);
    if (gameState === 'photo') return; // Only the picture
    for (let plant of standing) {
        push();
        translate(plant.x, plant.y);
        plant.drawLabels(plantCues(plant));
        pop();
    }
}

function drawTopUI(g) {
    const m = metrics();
    push();
    noStroke();
    drawPlank(0, g.hudH);
    stroke(...UI.edge);
    strokeWeight(2);
    line(0, g.hudH - 1, width, g.hudH - 1);
    pop();

    // Cash, with the change since it was last on screen
    if (shownMoney !== player.money) {
        if (shownMoney !== null) moneyChange = { amount: player.money - shownMoney, until: millis() + 2500 };
        shownMoney = player.money;
    }
    const recent = millis() < moneyChange.until;
    const sign = moneyChange.amount < 0 ? '−' : '+';
    drawHudTile(g.tiles[0], recent ? `${sign}$${abs(moneyChange.amount)}` : 'Cash', `[cash] $${player.money}`, UI.brass,
        recent ? UI.sage : null);

    drawSkyIndicator(g.tiles[1]);

    if (growLocation === 'outdoor') {
        const frost = weather.current === 'frost';
        drawHudTile(g.tiles[2], frost ? 'Frost warning' : 'Weather', WEATHER_LABELS[weather.current] || WEATHER_LABELS.clear,
            UI.ink, frost ? UI.warn : null);
    } else {
        const { lights, tank } = player.inventory;
        const water = barnWater();
        if (!water) drawHudTile(g.tiles[2], 'Grow light', `[light] ${lights.power}%`, UI.ink);
        else {
            const { level, out } = water;
            const name = level === 'empty' ? 'Refill reservoir' : level === 'low' ? 'Reservoir low'
                : out.length ? `No feed ${out.map(feed => FEED_LETTERS[feed]).join(', ')}` : `Grow light ${lights.power}%`;
            drawHudTile(g.tiles[2], name, `[reservoir] ${level === 'empty' ? 'Empty' : `${floor(tank)}/${RESERVOIR.holds}`}`, UI.ink,
                level === 'empty' ? UI.warn : level === 'low' || out.length ? UI.brass : null);
        }
    }

    // The message area says what to do next when there is no message
    if (!gamePaused && !notifications.length && seasonCardTime <= 0 && !selectedPlant) {
        push();
        noStroke();
        textFont(UI_FONT);
        textStyle(NORMAL);
        fill(...UI.soft);
        fitParagraph(plants.length ? '[select] Select a plant to care for it' : player.inventory.seeds.length
            ? '[plant] Press Plant to start a new crop' : '[store] Sell your harvest and breed plants for seeds', g.alerts, 13 * m.k, 9);
        pop();
    }
}

// === TRAY STRIP ===
// A card under each pot with its strain, its health and the one thing most worth knowing. It has the
// band that is kept clear below the pots, as wide as the tray's own slot, so it always fits however
// many trays there are, and takes nothing from the field or the care buttons.
const TRAY_WORDS = { water: 'Water', nitrogen: 'Feed N', phosphorus: 'Feed P', potassium: 'Feed K', warm: 'Frost' };
const TRAY_TAB = { water: 'status', nitrogen: 'status', phosphorus: 'status', potassium: 'status', pesticide: 'stats', warm: 'stats' }; // Which shows it

// { words: the same thing, longest first, tint, solid }
function trayState(plant) {
    const { action, level, title } = plantNeed(plant);
    if (level === 'ready') return { words: ['Ready to harvest', 'Ready'], tint: UI.sage, solid: true };
    const tint = level === 'urgent' ? UI.warn : UI.brass, solid = level === 'urgent';
    if (action === 'pesticide' || (level === 'fine' && plant.pests > 0)) {
        const share = pestPercent(plant.pests);
        return { words: [`Pests ${share}`, `[pests] ${share}`, '[pests]'], tint: action ? tint : UI.soft, solid };
    }
    if (level !== 'fine') return { words: [action === 'warm' ? 'Frost damage' : title, TRAY_WORDS[action], `[${action === 'warm' ? 'frost' : action}]`], tint, solid };
    const word = `${plant.stage[0].toUpperCase()}${plant.stage.slice(1)}`;
    return { words: [`${word} ${plantProgress(plant)}%`, word, 'Fine'], tint: UI.ink, solid: false };
}

function trayCard(plant) {
    const unit = plant.labelH / 44;
    const w = min(plant.slotW - 3, 190 * unit);
    return { x: plant.x - w / 2, y: plant.y + 26 * plant.viewScale + unit, w, h: plant.labelH - 3 * unit, unit };
}

function drawTrayStrip() {
    push();
    textFont(UI_FONT);
    for (let plant of plants) {
        const { x, y, w, h, unit } = trayCard(plant);
        const { words, tint, solid } = trayState(plant);
        const chosen = plant === selectedPlant;
        const narrow = w < 130 * unit;
        noStroke();
        fill(...(chosen ? UI.raised : UI.surface), 240);
        stroke(...(chosen ? UI.brass : solid ? tint : UI.edge));
        strokeWeight(chosen ? 2.5 : 1.5);
        rect(x + 1, y + 1, w - 2, h - 2, 8);
        noStroke();

        // Health, along the foot
        const inset = 6 * unit, barH = 4 * unit, barY = y + h - barH - 4 * unit, barW = w - inset * 2;
        fill(...UI.bg);
        rect(x + inset, barY, barW, barH, 2);
        fill(...(plant.health > 70 ? [100, 235, 120] : plant.health > 40 ? [250, 225, 90] : [255, 105, 95]));
        rect(x + inset, barY, barW * plant.health / 100, barH, 2);

        const top = y + 3 * unit, bodyH = barY - top - 1 * unit;
        const badge = narrow ? 18 * unit : bodyH;
        drawStrainBadge(plant.strain, x + inset * 0.7 + badge / 2, top + badge / 2, badge, plant.isFrostPlus());
        const left = x + inset * 0.7 + badge + 4 * unit, right = x + w - 4 * unit;
        const first = top + (narrow ? badge / 2 : bodyH * 0.3), second = narrow ? top + badge + (bodyH - badge) / 2 : top + bodyH * 0.77;
        textAlign(CENTER, CENTER);
        textStyle(BOLD);
        if (solid) {
            fill(...tint);
            rect(left - 1, first - 8 * unit, right - left + 2, 16 * unit, 5);
        }
        fill(...(solid ? [20, 20, 12] : tint));
        textSize(10 * unit);
        const word = words.find(w => wordsWidth(w) <= right - left - 4) || words[words.length - 1];
        fitText(word, (left + right) / 2, first + 0.5, right - left - 4, 12.5 * unit, 8.5);
        textStyle(NORMAL);
        fill(...(plant.gender === 'female' ? [255, 170, 210] : [170, 175, 255]));
        const name = `${plant.gender === 'female' ? '♀' : '♂'} ${plant.strain}`;
        if (narrow) fitText(name, x + w / 2, second, w - 7, 10 * unit, 8.5);
        else fitText(name, (left + right) / 2, second, right - left, 11 * unit);
    }
    pop();
}

// Over what drawTrayStrip() draws. The plants themselves can be pressed as well: see handlePress().
function trayButtons() {
    return plants.map((plant, i) => {
        const { x, y, w, h } = trayCard(plant);
        const btn = new Button(x, y, w, h, plant.strain, () => {
            selectPlant(plant);
            plantTab = TRAY_TAB[plantNeed(plant).action] || plantTab; // Open where its state is shown
        }, 'quiet', 'plant-slot-' + i);
        btn.ghost = true;
        return btn;
    });
}

// === PHOTO VIEW ===
// The field or the barn alone, filling the window, held still for a screenshot. The game stays paused,
// and nothing about it changes: the plant that was selected still is.
const PHOTO_HINT_MS = 2600;
let photo = null; // While it is open: { at: the moment it holds, left: of the hint, in milliseconds }

function openPhotoView() {
    playButtonSFX('confirm');
    photo = { at: millis(), left: PHOTO_HINT_MS };
    gameState = 'photo';
}

function drawPhotoView() {
    drawGrowingScreen();
    toastZone = null; // Messages wait
    const close = new Button(0, 0, width, height, 'Back to the pause menu', () => {
        playButtonSFX('close');
        photo = null;
        gameState = 'paused';
    }, 'quiet', 'escape');
    close.display = () => {}; // All of the window, and nothing to see
    buttons = [close];
    focusId = 'escape'; // So Enter and Space go back too
    focusState = gameState;

    if (photo.left <= 0) return;
    const m = metrics();
    push();
    drawingContext.globalAlpha = reducedMotion.matches ? 1 : min(1, photo.left / 400);
    textFont(UI_FONT);
    textStyle(BOLD);
    textSize(15 * m.k);
    const hint = '[photo] Tap or press Escape to go back';
    const w = min(width - m.pad * 2, wordsWidth(hint) + 32 * m.k), h = 40 * m.k;
    drawCard({ x: (width - w) / 2, y: height - h - m.pad * 2, w, h });
    fill(...UI.ink);
    textAlign(CENTER, CENTER);
    fitText(hint, width / 2, height - h / 2 - m.pad * 2, w - 16 * m.k, 15 * m.k);
    pop();
    photo.left -= min(deltaTime, 100);
}

function drawControlPanel(g) {
    const m = metrics();
    push();
    noStroke();
    drawPlank(g.controlsY, g.controlsH);
    stroke(...UI.edge);
    strokeWeight(2);
    line(0, g.controlsY, width, g.controlsY);
    noStroke();
    fill(...UI.bg, 150); // Behind the care buttons, setting them apart from the management ones
    const { care } = controlGroups(g);
    rect(care.x - 4, care.y - 4, care.w + 8, care.h + 8, 11);
    pop();
}

function setupGrowingButtons(g) {
    const m = metrics();
    const inv = player.inventory;
    const plant = selectedPlant;
    const need = plant && plantNeed(plant);
    const growing = plants.length;
    buttons = trayButtons();

    buttons.push(new Button(g.pause.x, g.pause.y, g.pause.w, g.pause.h, '[pause] Pause', () => {
        playButtonSFX();
        savedGameplayState = 'growing'; // Save the actual gameplay state
        previousGameState = 'growing';
        gameState = 'paused';
        gamePaused = true;
        flushRun();
    }, 'quiet', 'escape'));

    const meteor = meteorButton(g);
    if (meteor) buttons.push(meteor);

    const { toggle } = plantPanel(g.details);
    if (plant && toggle) {
        buttons.push(new Button(toggle.x, toggle.y, toggle.w, toggle.h, plantTab === 'stats' ? '[status] Status' : '[details] Stats', () => {
            playButtonSFX('tab');
            plantTab = plantTab === 'stats' ? 'status' : 'stats';
        }, 'quiet', 'plant-tab'));
    }

    // An action that cannot be used is dimmed, not disabled: its note says why in short,
    // and pressing it says why in full without spending anything.
    const action = (id, label, note, problem, run, look = 'secondary') => ({
        id, label, note, look, dimmed: !!problem, action: () => {
            playButtonSFX();
            if (problem) addNotification(problem, 'error');
            else run();
        }
    });
    // Care for the selected plant: cost and stock are in units, value is what the action changes
    const care = (id, label, name, cost, stock, value, done, apply) => {
        const amount = stock > 999 ? '999+' : floor(stock);
        const problem = stock < cost ? `Not enough ${name}: ${amount} of ${cost}. Buy more in the shop.`
            : !plant ? 'Select a plant first' : done ? `${plant.strain}: ${done[1]}` : null;
        const note = stock < cost ? `Have ${amount}/${cost}` : !plant ? `${amount} left` : done ? done[0] : `−${cost} of ${amount}`;
        const item = action(id, label, note, problem, () => {
            const before = value();
            apply();
            showChange(plant, id, before, value());
            storyDid(id);
        });
        item.suggested = !problem && !!need && need.action === id;
        return item;
    };
    const feed = (label, name, cue) => care(name, label, name, 5, inv.nutrients[name],
        () => plant.nutrients[name], plant && plant.nutrients[name] >= 99.5 && ['Full', `${name} is already full`], () => {
            plant.feed(name, 30);
            inv.nutrients[name] -= 5;
            actionDone(cue);
        });
    const tools = [
        care('water', '[water] Water', 'water', 10, inv.water, () => plant.water,
            plant && plant.water >= 99.5 && ['Full', 'water is already full'], () => {
                plant.addWater(30);
                inv.water -= 10;
                actionDone('water');
            }),
        feed('[nitrogen] Feed N', 'nitrogen', 'scoop'),
        feed('[phosphorus] Feed P', 'phosphorus', 'granules'),
        feed('[potassium] Feed K', 'potassium', 'mix'),
        care('pesticide', '[pests] Spray', 'pest spray', 1, inv.pesticide, () => plant.pests,
            plant && plant.pests <= 0 && ['No pests', 'no pests to treat'], () => {
                plant.treatPests();
                inv.pesticide -= 1;
                actionDone('spray');
                dropNotifications({ about: 'pests', plant }); // Its number is out of date
                if (plant.pests <= 0) recordAchievement({ pestsCleared: 1 }); // Saves the run too
            })
    ];
    if (growLocation === 'outdoor') {
        const frosted = plant && (plant.frostExposure > 0 || plant.frostDamage > 0);
        const warm = action('warm', '[frost] Warm', !plant || frosted ? 'Free' : 'No frost',
            !plant ? 'Select a plant first' : !frosted ? `${plant.strain}: no frost to treat` : null, () => {
                const before = plant.frostDamage;
                plant.warm();
                actionDone();
                dropNotifications({ about: 'frost', plant });
                showChange(plant, 'warm', before, plant.frostDamage);
            });
        warm.suggested = !!need && need.action === 'warm';
        tools.push(warm);
    } else if (inv.reservoir) {
        const room = RESERVOIR.holds - inv.tank;
        const refill = action('refill', '[reservoir] Refill', room < 1 ? 'Full' : inv.water < 1 ? 'No water' : `+${floor(min(room, inv.water))}`,
            room < 1 ? 'The reservoir is already full' : inv.water < 1 ? 'No water in stock to refill it with. Buy more in the store.' : null, () => {
                const moved = fillReservoir();
                actionDone('fill');
                addNotification(`[reservoir] Added ${floor(moved)} water. The reservoir holds ${floor(inv.tank)} of ${RESERVOIR.holds}`, 'success', { about: 'reservoir' });
            });
        refill.suggested = barnWater().level !== 'fine' && inv.water >= 1;
        tools.push(refill);
    }

    const ready = plant && plant.stage === 'harvest';
    const waiting = plants.filter(p => p.stage === 'harvest').length;
    const full = growing >= trayCount();
    const manage = [
        action('harvest', '[harvest] Harvest',
            ready ? (plant.gender === 'female' ? `${plant.yield}g ready` : 'Seeds ready')
                : plant ? `${plantProgress(plant)}% grown` : waiting ? `${waiting} ready` : 'None ready',
            ready ? null : plant ? `${plant.strain} is not ready: ${plantProgress(plant)}% grown`
                : waiting ? 'Select the ready plant first' : 'No plant is ready to harvest',
            () => requestHarvest(plant), ready ? 'primary' : 'secondary'),
        action('plant', '[plant] Plant', full ? `Full ${growing}/${trayCount()}` : inv.seeds.length ? `${inv.seeds.length} seed${inv.seeds.length > 1 ? 's' : ''}` : 'No seeds',
            full ? `All ${trayCount()} trays are full. Harvest a plant first.` : inv.seeds.length ? null : 'No seeds. Harvest or breed plants to get some.',
            plantNewSeed, growing ? 'secondary' : 'primary'),
        action('shop', '[store] Store', player.harvestedWeed.length ? `${player.harvestedWeed.length} to sell` : 'Supplies', null, openStore)
    ];
    if (ready) manage[0].strain = plant.strain;
    // Out of what the plant needs: the way forward is the store
    const water = growLocation === 'indoor' && barnWater();
    manage[2].suggested = tools.some(t => need && need.action === t.id && t.note.startsWith('Have ')) ||
        (!!water && (water.out.length > 0 || (water.level !== 'fine' && inv.water < 1)));

    const groups = controlGroups(g);
    const place = (area, items, shares) => {
        const unit = (area.w - groups.gap * (items.length - 1)) / shares.reduce((a, b) => a + b, 0);
        let x = area.x;
        const row = items.map((item, i) => {
            const btn = new Button(x, area.y, unit * shares[i], area.h, item.label, item.action, item.look, item.id);
            push();
            textFont(UI_FONT);
            textSize(10);
            btn.note = textWidth(item.note) > btn.w - 6 ? item.note.replace(' of ', '/') : item.note;
            pop();
            btn.dimmed = item.dimmed;
            btn.suggested = item.suggested;
            btn.strain = item.strain || '';
            x += btn.w + groups.gap;
            return btn;
        });
        buttons.push(...matchButtons(row));
    };

    // Care actions that cannot all be 44px wide share pages, with More as the last button
    const fits = max(2, floor((groups.care.w + groups.gap) / (44 + groups.gap)));
    let shown = tools;
    if (fits < tools.length) {
        const perPage = fits - 1;
        const pages = ceil(tools.length / perPage);
        const page = min(carePage, pages - 1);
        shown = tools.slice(page * perPage, (page + 1) * perPage);
        shown.push({
            id: 'more', label: '[more] More', note: `${page + 1} / ${pages}`, look: 'quiet',
            suggested: tools.some(t => t.suggested && !shown.includes(t)),
            action: () => {
                playButtonSFX('tab');
                carePage = (page + 1) % pages;
            }
        });
    }
    place(groups.care, shown, shown.map(() => 1));
    place(groups.manage, manage, [1.45, 1, 1]);
}

function drawPlantDetails(plant, r) {
    if (!plant) return;
    const m = metrics();
    const { compact, full, head, body } = plantPanel(r);
    const stats = plantTab === 'stats';

    push();
    drawCard(r, 'live');
    textFont(UI_FONT);

    // Strain and stage
    let x = head.x;
    const badge = min(head.h, 48 * m.k, head.w * (head.w < 160 * m.k ? 0.2 : 0.34));
    drawStrainBadge(plant.strain, x + badge / 2, head.y + head.h / 2, badge, plant.isFrostPlus());
    x += badge + 7 * m.k;
    const textW = head.x + head.w - x;
    textStyle(BOLD);
    fill(...UI.ink);
    fitParagraph(`${plant.gender === 'female' ? '♀' : '♂'} ${plant.strain}`,
        { x, y: head.y, w: textW, h: head.h * 0.62 }, 15 * m.k, 9, LEFT);
    textStyle(NORMAL);
    fill(...UI.soft);
    textAlign(LEFT, CENTER);
    const stage = plant.stage === 'harvest' ? `[ready] Ready${head.w < 160 * m.k ? '' : ' to harvest'}` : `${plant.stage[0].toUpperCase()}${plant.stage.slice(1)}`;
    const now = stage + (plant.stage === 'harvest' ? '' : ` • ${plantProgress(plant)}%`);
    const speed = growthSpeed(plant.strain); // Its two traits are under the stats, and the one that shows is here too, if there is room
    textSize(9);
    const shown = (speed > 1 ? [`${now} • ${speed}x growth`, `${now} • ${speed}x`] : []).find(words => wordsWidth(words) <= textW) || now;
    fitText(shown, x, head.y + head.h * 0.82, textW, 13 * m.k);

    // Health, the most urgent need, and water and feed. Where there is no room for the other stats
    // they have a tab, which keeps the need line so that care still shows what it did.
    const gap = (compact ? 4 : 5) * m.k;
    const { vitals, others } = plantStats(plant);
    const line = min(27 * m.k, body.h * 0.4); // Height of the need as one line
    const end = body.y + body.h;
    if (stats) {
        drawPlantStats(others, { ...body, h: body.h - line - gap }, constrain(floor(body.w / (84 * m.k)), 2, 4));
        drawPlantNeed(plant, { ...body, y: end - line, h: line });
    } else if (full) {
        let y = body.y;
        drawPlantHealth(plant, { ...body, y, h: 30 * m.k }, false);
        y += 30 * m.k + gap;
        drawPlantNeed(plant, { ...body, y, h: 46 * m.k });
        y += 46 * m.k + gap;
        y += drawPlantStats(vitals, { ...body, y, h: 54 * m.k }, 2, true) + gap;
        drawPlantStats(others, { ...body, y, h: end - y }, 2);
    } else {
        // Health gives way first when the panel is very low
        const rows = body.w >= 300 * m.k ? 1 : 2;
        const vitalsH = min((rows * 24 + (rows - 1) * 4) * m.k, (body.h - line - gap) * (compact ? 1 : 0.72));
        const healthH = body.h - line - vitalsH - gap * 2;
        if (healthH >= 11 * m.k) drawPlantHealth(plant, { ...body, h: min(healthH, 16 * m.k) }, true);
        drawPlantNeed(plant, { ...body, y: end - line, h: line });
        drawPlantStats(vitals, { ...body, y: end - line - gap - vitalsH, h: vitalsH }, 4 / rows, true);
    }
    pop();
}

function harvestPlant(plant, cue = 'snip') {
    if (!plants.includes(plant) || plant.stage !== 'harvest') return;
    actionDone(cue);
    const full = plants.length > BASE_TRAYS; // Every tray in use, the fifth one too
    // FROST+ (see FROST above) passes on through this harvest's seeds. Seeds from a cross start without it.
    const frostPlus = plant.isFrostPlus();
    const mark = frostPlus ? { frostPlus: true } : {};
    const label = (frostPlus ? 'FROST+ ' : '') + plant.strain;
    if (frostPlus && !frostPlusStrains(player).includes(plant.strain)) {
        player.frostPlusStrains = [...frostPlusStrains(player), plant.strain];
        logJournal({ kind: 'frost', strain: plant.strain });
    }

    if (plant.gender === 'female') {
        let harvestedAmount = plant.yield;
        let quality = floor(plant.health);
        let pricePerGram = floor(strainDatabase[plant.strain].price * (quality / 100)) + (frostPlus ? FROST.priceBonus : 0);

        if (harvestedAmount > 0) player.harvestedWeed.push({
            id: player.nextBatch++,
            strain: plant.strain,
            amount: harvestedAmount,
            quality: quality,
            price: pricePerGram,
            location: plant.location, // Where it grew, wherever the player goes later
            ...mark
        });

        if (harvestedAmount > 0) addNotification(`[harvest] Harvested ${harvestedAmount}g of ${label}!`, 'success', { strain: plant.strain });
        else addNotification(`[harvest] This ${label} was too weak to give a harvest`, 'warning', { strain: plant.strain });
        if (frostPlus && harvestedAmount > 0) addNotification(`[frost] FROST+ bonus: +${FROST.potencyBonus} potency, +$${FROST.priceBonus}/g`, 'success', { strain: plant.strain });

        // Collect 1-2 seeds from healthy female plants (70%+ health)
        if (plant.health >= 70) {
            let seedCount = floor(random(1, 3));
            for (let i = 0; i < seedCount; i++) {
                player.inventory.seeds.push({
                    strain: plant.strain,
                    gender: 'female',
                    quality: plant.health / 100,
                    ...mark
                });
            }
            addNotification(`[seeds] Also collected ${seedCount} ${label} seed(s)!`, 'success', { strain: plant.strain });
        }

        if (!player.completedFirstHarvest) {
            player.completedFirstHarvest = true;
            addNotification('[ready] First harvest complete! Try cross-breeding to unlock new strains!', 'success');
        }
    } else {
        // Male plant - harvest many seeds
        let seedCount = floor(random(5, 12));
        for (let i = 0; i < seedCount; i++) {
            player.inventory.seeds.push({
                strain: plant.strain,
                gender: 'male',
                quality: plant.health / 100,
                ...mark
            });
        }
        addNotification(`[seeds] Collected ${seedCount} ${label} seeds from male plant!`, 'success', { strain: plant.strain });
    }

    // Remove plant
    plants = plants.filter(p => p !== plant);
    selectedPlant = null;

    recordAchievement({
        harvests: 1,
        [plant.location === 'indoor' ? 'indoorHarvests' : 'outdoorHarvests']: 1,
        frostHarvests: frostPlus ? 1 : 0,
        fullHarvests: full ? 1 : 0,
        yieldTotal: plant.gender === 'female' ? plant.yield : 0
    });
    if (frostPlus) storyDid('frost');
    storyDid('harvest');
}

function plantNewSeed() {
    if (player.inventory.seeds.length === 0) {
        addNotification('[warning] No seeds available!', 'error');
        return;
    }

    // Go to seed selection screen
    gameState = 'seedSelect';
}

// === TRIMMING ===
// Harvesting a ripe female plant opens a close-up of it. Each marked stem is cut once: by swiping
// across it with a finger or a pen, by tracing a ring round it with a mouse, or with the Snip button.
// Nothing about the plant or the run changes here. The last cut and Quick Harvest both end in
// commitTrim(), which is the only way out that harvests. The game is paused, and a reload finds the
// plant as it was. Cuts belong to places on the plant, so they stay put when the window changes.
const TRIM_MOST = 5; // Stems to cut. The smaller flowers go with the nearest one.
const TRIM_APART = 0.22; // Least distance between two of them, in plant heights
const TRIM_FALL_MS = 520, TRIM_REST_MS = 260; // A nug's fall, and the look at a full tray
const TRIM_SNIP_MS = 90; // Between two snips heard, when one swipe cuts several
const TRACE_PARTS = 16, TRACE_NEEDED = 13; // Of the way round
let trim = null; // While open: { plant, shape, targets, falls, snips, drag, finish }
let pointerKind = window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse'; // What was last used: also 'keys'

const ripeFemale = plant => plants.includes(plant) && plant.stage === 'harvest' && plant.gender === 'female';

// What the Harvest button does. A plant that only gives seeds is harvested at once.
function requestHarvest(plant) {
    if (ripeFemale(plant)) openTrim(plant);
    else harvestPlant(plant);
}

function openTrim(plant) {
    const shape = plant.shape();
    // The largest flowers that stand far enough apart, then the rest shared out among them
    const targets = [];
    for (let flower of [...shape.flowers].sort((a, b) => b.size - a.size)) {
        if (targets.length < TRIM_MOST && targets.every(t => dist(t.x, t.y, flower.x, flower.y) >= plant.height * TRIM_APART)) {
            targets.push({ x: flower.x, y: flower.y, flowers: [], cut: false, traced: new Set() });
        }
    }
    for (let flower of shape.flowers) {
        targets.reduce((a, b) => dist(b.x, b.y, flower.x, flower.y) < dist(a.x, a.y, flower.x, flower.y) ? b : a).flowers.push(flower);
    }
    targets.sort((a, b) => b.y - a.y); // From the bottom up
    trim = { plant, shape, targets, falls: [], snips: 0, sinceSnip: TRIM_SNIP_MS, drag: null, finish: null };
    gameState = 'trim';
    gamePaused = true;
    focusId = 'trim-cut';
    focusState = gameState;
    const talk = STORY_TALKS.find(({ id }) => id === 'trim');
    if (!talked('trim') && (player.story.mode === 'story' || player.story.step !== null)) {
        storyTalk = talk;
        storyLine = storyPart = 0;
    }
}

function closeTrim() {
    trim = null;
    gamePaused = false;
    gameState = 'growing';
}

// The one way a trimmed plant is harvested. It is checked again here, and again by harvestPlant().
function commitTrim(cue) {
    if (!trim) return;
    const { plant } = trim;
    closeTrim();
    if (!ripeFemale(plant)) return addNotification('That plant can no longer be harvested', 'error');
    harvestPlant(plant, cue);
}

const trimNext = () => trim.targets.find(target => target === trim.aimed && !target.cut) || trim.targets.find(target => !target.cut) || null;

// A target counts once, however often it is crossed, traced or asked for
function cutTarget(target) {
    if (!trim || !target || target.cut || trim.finish !== null) return;
    target.cut = true;
    trim.snips++;
    for (let flower of target.flowers) trim.falls.push({ flower, spin: fxNoise(flower.i + 3, 5) * 2 - 1, slot: trim.falls.length, t: reducedMotion.matches ? 1 : -0.12 * target.flowers.indexOf(flower) });
    if (trim.targets.every(t => t.cut)) trim.finish = TRIM_REST_MS;
}

// Once a frame, before the screen is drawn
function updateTrim() {
    if (!trim || gameState !== 'trim' || modal) return;
    const passed = min(deltaTime, 50);
    trim.sinceSnip += passed;
    if (trim.snips && trim.sinceSnip >= TRIM_SNIP_MS) { // Every cut is heard and felt
        trim.snips--;
        trim.sinceSnip = 0;
        playCue('snip');
        buzz('snip');
    }
    for (let fall of trim.falls) fall.t = min(1, fall.t + passed / TRIM_FALL_MS);
    if (trim.finish === null || trim.snips || trim.falls.some(fall => fall.t < 1)) return;
    trim.finish -= passed;
    if (trim.finish > 0) return;
    guardRepeats({ all: true }); // A last swipe or key press was not meant for the field
    commitTrim('confirm');
    beginTransition('trim');
}

// Where things are: the plant from its lowest flower up, over a tray, over the buttons
function trimLayout() {
    const m = metrics();
    const { plant, shape } = trim;
    const top = m.pad + headerHeight(true, !!storyStrip()) + m.gap;
    const foot = footerArea().y - m.gap;
    const trayH = (m.short ? 42 : 62) * m.k;
    const w = min(width - m.pad * 2, 620 * m.k);
    const view = { x: (width - w) / 2, y: top, w, h: foot - top };
    const tray = { x: view.x + w * 0.08, y: foot - trayH - 4 * m.k, w: w * 0.84, h: trayH };
    const low = max(...shape.flowers.map(f => f.y)) + plant.height * 0.1;
    const high = min(...shape.flowers.map(f => f.y - f.size * 1.08));
    const half = max(...shape.flowers.map(f => abs(f.x) + f.size * 0.35), ...shape.leaves.map(l => abs(l.x) + l.size * 0.5)); // Leaf tips may be cut off
    const scaleBy = min((tray.y - view.y - 8 * m.k) / (low - high), view.w / (half * 2));
    return { view, tray, scale: scaleBy, x: width / 2, y: tray.y - 2 * m.k - low * scaleBy, ring: 25 * m.k };
}

const trimPoint = (g, { x, y }) => ({ x: g.x + x * g.scale, y: g.y + y * g.scale });

// --- Cutting by pointer ---
function trimDown(x, y) {
    if (trim.finish !== null) return;
    const g = trimLayout();
    trim.drag = { x, y, moved: 0 };
    if (pointerKind !== 'mouse') return;
    // The one being traced: whichever ring the press is on, or the highlighted one
    const near = trim.targets.filter(t => !t.cut).map(target => ({ target, away: dist(x, y, trimPoint(g, target).x, trimPoint(g, target).y) }))
        .filter(({ away }) => away < g.ring * 1.5).sort((a, b) => a.away - b.away)[0];
    if (near && near.target !== trimNext()) trim.aimed = near.target;
    traceAt(g, x, y);
}

function trimMove(x, y) {
    const { drag } = trim;
    if (!drag || trim.finish !== null || modal) return;
    const g = trimLayout();
    const length = dist(drag.x, drag.y, x, y);
    drag.moved += length;
    if (pointerKind === 'mouse') {
        const steps = ceil(length / 4); // A quick hand sends few points
        for (let i = 1; i <= steps; i++) if (traceAt(g, lerp(drag.x, x, i / steps), lerp(drag.y, y, i / steps))) break;
    } else if (drag.moved >= 14) { // A tap or a resting finger cuts nothing
        for (let target of trim.targets) {
            const p = trimPoint(g, target);
            if (!target.cut && segmentDistance(p, drag, { x, y }) <= g.ring * 0.62) cutTarget(target);
        }
    }
    Object.assign(drag, { x, y });
}

function segmentDistance(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const along = dx || dy ? constrain(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy), 0, 1) : 0;
    return dist(p.x, p.y, a.x + dx * along, a.y + dy * along);
}

// Note the part of the ring this point is beside. Returns whether that closed it.
function traceAt(g, x, y) {
    const target = trimNext();
    if (!target) return false;
    const p = trimPoint(g, target), away = dist(x, y, p.x, p.y);
    if (away < g.ring * 0.4 || away > g.ring * 1.9) return false;
    target.traced.add(floor((atan2(y - p.y, x - p.x) / TWO_PI + 1) * TRACE_PARTS) % TRACE_PARTS);
    if (target.traced.size < TRACE_NEEDED) return false;
    trim.drag.moved = 0;
    cutTarget(target);
    return true;
}

// --- Screen ---
function drawTrimScreen() {
    const m = metrics();
    const { plant, targets, shape, falls } = trim;
    push();
    drawMenuBackdrop();
    buttons = [];
    const g = trimLayout();
    const left = targets.filter(t => !t.cut).length;
    drawHeader(`Trim ${plant.strain}`, left === 0 ? '[check] All cut' : `${{
        touch: 'Swipe across the marked stems', mouse: 'Press and drag round the ring', keys: 'Press Enter to snip'
    }[pointerKind]} • ${targets.length - left}/${targets.length}`);
    toastZone = null; // Messages wait

    // The same parts as in the field, without the sway, and without the flowers that are off
    const held = plant.viewScale;
    plant.viewScale = g.scale;
    const view = plant.artView(true);
    const on = targets.flatMap(t => t.cut ? [] : t.flowers).sort((a, b) => a.i - b.i);
    const art = { ...view, shape: { ...shape, flowers: on } };
    const ctx = drawingContext;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, g.view.y - 4 * m.k, width, g.tray.y - g.view.y + 14 * m.k); // Down to behind the tray's far edge
    ctx.clip();
    push();
    translate(g.x, g.y);
    scale(g.scale);
    plant.drawBody(art);
    plant.drawSurfaceFx(art);
    pop();
    ctx.restore();

    drawTrimTray(g, m);
    for (let { flower, spin, slot, t } of falls) {
        const from = trimPoint(g, flower);
        const fell = max(0, t) ** 2;
        // Two rows, filled from the middle outwards
        const places = max(1, ceil(shape.flowers.length / 2));
        const row = floor(slot / places), at = slot % places;
        const across = (at % 2 ? 1 : -1) * ceil(at / 2) / places + row * 0.5 / places;
        const to = { x: g.tray.x + g.tray.w * (0.5 + across * 0.86), y: g.tray.y + g.tray.h * (row ? 0.56 : 0.38) };
        // Nearly as large as the tray allows, and the small ones not lost beside the top one
        const most = min(g.tray.h * 1.25, g.tray.w / places * 2.2) * sqrt(flower.size / max(...shape.flowers.map(f => f.size))) / flower.size;
        push();
        translate(lerp(from.x, to.x, fell), lerp(from.y - flower.size * g.scale / 2, to.y, fell));
        rotate(flower.tilt + spin * 1.5 * fell);
        scale(lerp(g.scale, min(g.scale, most), fell));
        plant.drawFlower({ ...flower, x: 0, y: flower.size / 2, tilt: 0 }, view);
        pop();
    }
    plant.viewScale = held;
    drawTrimLip(g, m);
    drawTrimMarks(g, m);

    const done = trim.finish !== null;
    const f = footerArea();
    const w = (f.w - m.gap * 2) / 3;
    const add = (i, label, action, look, id) => {
        const btn = new Button(f.x + i * (w + m.gap), f.y, w, f.h, label, action, look, id);
        btn.enabled = !done;
        buttons.push(btn);
    };
    add(0, '[back] Cancel', () => {
        playButtonSFX('close');
        closeTrim();
    }, 'quiet', 'escape');
    add(1, '[harvest] Snip', () => cutTarget(trimNext()), 'secondary', 'trim-cut');
    add(2, '[ready] Quick Harvest', () => commitTrim('snip'), 'primary', 'trim-quick');
    matchButtons(buttons);
    pop();
}

function drawTrimTray({ tray: r }, m) {
    noStroke();
    fill(0, 0, 0, 110);
    rect(r.x - 4 * m.k, r.y + 6 * m.k, r.w + 8 * m.k, r.h, 12);
    fill(96, 62, 36);
    stroke(58, 36, 20);
    strokeWeight(2);
    rect(r.x, r.y, r.w, r.h, 12);
    noStroke();
    fill(66, 42, 25);
    rect(r.x + 7 * m.k, r.y + 6 * m.k, r.w - 14 * m.k, r.h - 14 * m.k, 8);
}

// The near edge of the tray, in front of what lies in it
function drawTrimLip({ tray: r }, m) {
    noStroke();
    fill(122, 80, 46);
    rect(r.x, r.y + r.h - 9 * m.k, r.w, 9 * m.k, 4, 4, 12, 12);
    fill(168, 116, 70);
    rect(r.x + 6 * m.k, r.y + r.h - 9 * m.k, r.w - 12 * m.k, 2 * m.k);
}

function drawTrimMarks(g, m) {
    const next = trimNext();
    const ctx = drawingContext;
    for (let target of trim.targets) {
        if (target.cut) continue;
        const p = trimPoint(g, target);
        const aimed = target === next, one = pointerKind !== 'touch' && pointerKind !== 'pen';
        push();
        translate(p.x, p.y);
        noFill();
        if (one && !aimed) { // Its turn will come
            stroke(...UI.bg);
            strokeWeight(6 * m.k);
            point(0, 0);
            stroke(...UI.soft);
            strokeWeight(4 * m.k);
            point(0, 0);
            pop();
            continue;
        }
        const r = one ? g.ring : g.ring * 0.62;
        for (let [tint, weight] of [[UI.bg, 5.5], [UI.brass, 3]]) { // Dark under light, over any strain
            stroke(...tint);
            strokeWeight(weight * m.k);
            line(-r * 0.62, 0, r * 0.62, 0);
            ctx.setLineDash(one ? [6 * m.k, 5 * m.k] : []);
            ellipse(0, 0, r * 2, r * 2);
            ctx.setLineDash([]);
        }
        if (one) {
            stroke(...UI.sage);
            strokeWeight(5 * m.k);
            for (let part of target.traced) arc(0, 0, r * 2, r * 2, part / TRACE_PARTS * TWO_PI, (part + 1) / TRACE_PARTS * TWO_PI);
        }
        pop();
    }
}

// === SEED SELECTION SCREEN ===
function plantSeedOfStrain(strainName, frostPlus) {
    playButtonSFX();
    if (plants.length >= trayCount()) return;
    let seedIndex = player.inventory.seeds.findIndex(s => s.strain === strainName && !!s.frostPlus === frostPlus);
    if (seedIndex !== -1) {
        let seed = player.inventory.seeds.splice(seedIndex, 1)[0];
        let plant = new Plant(seed.strain, growLocation, width / 2, height / 2);
        plant.frostPlus = frostPlus;
        plants.push(plant);
        actionDone('confirm');
        addNotification(`[plant] Planted ${seed.strain} seed!`, 'success', { strain: seed.strain });
        gameState = 'growing';
        recordAchievement({ planted: 1 });
        storyDid('plant');
    }
}

let seedTab = 'all';

function drawSeedSelectScreen() {
    push();
    drawMenuBackdrop();
    buttons = [];

    const m = metrics();
    // One card per strain, with FROST+ seeds kept apart from ordinary ones
    const groups = {};
    for (let seed of player.inventory.seeds) {
        const id = seed.strain + (seed.frostPlus ? '+' : '');
        groups[id] = groups[id] || { name: seed.strain, frostPlus: !!seed.frostPlus, count: 0 };
        groups[id].count++;
    }
    const all = Object.values(groups);
    const frosty = all.filter(g => g.frostPlus);
    const tabbed = frosty.length > 0; // Only worth the space once there is something to filter
    const tab = tabbed ? seedTab : 'all';
    const shown = tab === 'frost' ? frosty : all;
    const total = list => list.reduce((sum, g) => sum + g.count, 0);

    // The page label depends on the grid, which only depends on the header height
    const area = drawHeader('', ' ');
    area.h -= m.btn + m.gap;
    if (tabbed) {
        const used = drawTabs(area.y, [{ id: 'all', label: `All (${total(all)})` }, { id: 'frost', label: `[frost] FROST+ (${total(frosty)})` }],
            tab, id => { seedTab = id; });
        area.y += used;
        area.h -= used;
    }
    const cardW = (m.short || m.portrait ? 150 : 175) * m.k;
    const key = tab === 'frost' ? 'seeds-frost' : 'seeds';
    const grid = gridLayout(area, shown.length, cardW, 160 * m.k, 250 * m.k, 250 * m.k);
    const { page, items } = pageOf(key, shown.length, grid);
    drawHeader('Plant a seed', `Seeds available: ${player.inventory.seeds.length}`);

    for (let { index, cell } of items) {
        const g = shown[index];
        drawStrainCard(cell, {
            screen: 'seeds', ...g,
            action: { label: '[plant] Plant', id: `plant-${g.name}${g.frostPlus ? '+' : ''}`, run: () => plantSeedOfStrain(g.name, g.frostPlus) }
        });
    }

    drawFooter(grid, page, key, { label: '[back] Back', action: () => {
        playButtonSFX('close');
        gameState = 'growing';
    } });
    pop();
}

// === FARM STORE ===
const money = value => '$' + value.toLocaleString('en-US', { maximumFractionDigits: 2 });

const SUPPLIES = [
    { name: 'Water', icon: 'water', pack: 50, unit: 'units', cost: 20, stock: inv => [inv, 'water'] },
    { name: 'Nitrogen', icon: 'nitrogen', pack: 20, unit: 'units', cost: 30, stock: inv => [inv.nutrients, 'nitrogen'] },
    { name: 'Phosphorus', icon: 'phosphorus', pack: 20, unit: 'units', cost: 30, stock: inv => [inv.nutrients, 'phosphorus'] },
    { name: 'Potassium', icon: 'potassium', pack: 20, unit: 'units', cost: 30, stock: inv => [inv.nutrients, 'potassium'] },
    { name: 'Pest spray', icon: 'pests', pack: 5, unit: 'uses', cost: 40, stock: inv => [inv, 'pesticide'] }
];

// Each is bought once and lasts the whole game. place: where it does its work, or null for both places.
// needs: the id of one that has to come first. water: what it holds or uses, for the indoor ones.
// The barn's three are priced to come one after another: the lamps from starting cash, the reservoir
// from part of a first good harvest, and the drip feed from one or two more. All cost less than the tray.
const UPGRADES = [
    {
        id: 'lights', name: 'Better lights', icon: 'light', cost: 200, place: 'indoor',
        effect: `Raises grow light power to 150%. Indoor plants grow ${Math.round((LIGHT_BOOST - 1) * 100)}% faster, for bigger harvests.`, water: 'uses none',
        owned: inv => inv.lights.power >= 150,
        give: inv => { inv.lights = { type: 'advanced', power: 150 }; }
    },
    {
        id: 'reservoir', name: 'Water reservoir', icon: 'reservoir', cost: 1500, place: 'indoor',
        effect: `Holds ${RESERVOIR.holds} water. Any indoor plant under ${RESERVOIR.below}% gets ${RESERVOIR.dose} units (+${RESERVOIR.dose * WATER_PER_UNIT}%) from it. Refill it from your water.`,
        water: `holds ${RESERVOIR.holds}, uses ${RESERVOIR.dose} each time`,
        owned: inv => inv.reservoir,
        give: inv => { inv.reservoir = true; }
    },
    {
        id: 'drip', name: 'Drip feed', icon: 'drip', cost: 6000, place: 'indoor', needs: 'reservoir',
        effect: `Keeps indoor plants at ${DRIP.water}% water and ${DRIP.feed}% N, P and K, for better quality. Takes 1 reservoir water per ${WATER_PER_UNIT}% and 1 of your feed per ${FEED_PER_UNIT}%.`,
        water: `1 unit per ${WATER_PER_UNIT}%, from the reservoir`,
        owned: inv => inv.dripFeed,
        give: inv => { inv.dripFeed = true; }
    },
    {
        id: 'cover', name: 'Frost cover', icon: 'cover', cost: 150, place: 'outdoor',
        effect: `Cuts frost damage by ${100 - FROST.coverDamage * 100}%. Plants still gather FROST+ exposure at full speed.`,
        owned: inv => inv.frostCover,
        give: inv => { inv.frostCover = true; }
    },
    { // Three or four good starter harvests ($3,900 to $4,900 each), or two of a strain bred from them
        id: 'tray', name: 'Fifth tray', icon: 'tray', cost: 15000, place: null,
        effect: `Adds a tray, so you can grow ${BASE_TRAYS + 1} plants at once instead of ${BASE_TRAYS}.`,
        owned: inv => inv.extraTray,
        give: inv => { inv.extraTray = true; }
    }
];

const STARTER_SEED_PRICE = 15;
// Bred strains cost more to restock the more their harvest is worth
const seedPrice = name => STARTER_STRAINS.includes(name) ? STARTER_SEED_PRICE : strainDatabase[name].price * 2;

// --- Harvest Market orders ---
// Beside the base buyer, two buyers at a time each want one kind of harvest and pay a little more
// for it. A new order opens every ORDER_EVERY days and stays for ORDER_DAYS. Everything about it
// follows from the run's id, its number and the strains unlocked when it opened, so a reload cannot
// change it. Open orders are kept in player.market: { id, kind, strain, quality, premium, size, left }.
const ORDER_EVERY = 3;
const ORDER_DAYS = 6;
// What an order can ask for. who: whose market orders are of this kind, see THE PLUGS.
const BATCH_SPREAD = 5; // Percent of quality either side of the first delivery that still counts as the same batch
const VARIETY = 3; // Strains, in equal parts
const ORDER_KINDS = [
    { kind: 'grade', who: 'darnell', wants: o => `Quality ${o.quality}% or more`, takes: (o, batch) => batch.quality >= o.quality },
    { kind: 'strain', who: 'sunny', wants: o => `${o.strain} only`, takes: (o, batch) => batch.strain === o.strain },
    { kind: 'variety', who: 'sunny', wants: o => `${VARIETY} strains, ${o.size / VARIETY}g of each`,
        takes: (o, batch) => strainGrams(o, batch.strain) > 0 ? orderLeft(o, batch) >= 1 : Object.keys(gotOf(o).strains).length < VARIETY },
    { kind: 'frost', who: 'june', wants: () => 'FROST+ harvests only', takes: (o, batch) => !!batch.frostPlus },
    { kind: 'bulk', who: 'june', wants: o => `Any strain, ${o.quality}% or more`, takes: (o, batch) => batch.quality >= o.quality },
    { kind: 'value', who: 'marty', wants: o => `Base price ${money(o.cap)}/g or less`, takes: (o, batch) => batch.price <= o.cap },
    { kind: 'indoor', who: 'nina', wants: o => `Grown indoors, ${o.quality}% or more`, takes: (o, batch) => batch.location === 'indoor' && batch.quality >= o.quality },
    { kind: 'batch', who: 'trent', wants: o => {
        const { first } = gotOf(o);
        return first ? `${first.strain}, ${max(o.quality, ceil(first.quality - BATCH_SPREAD))}% to ${min(100, floor(first.quality + BATCH_SPREAD))}%` : `One batch, ${o.quality}% or more`;
    }, takes: (o, batch) => {
        const { first } = gotOf(o);
        return batch.quality >= o.quality && (!first || (batch.strain === first.strain && abs(batch.quality - first.quality) <= BATCH_SPREAD));
    } }
];

const today = () => floor(gameTime / DAY_TICKS);
const kindOf = order => ORDER_KINDS.find(({ kind }) => kind === order.kind);
const whoOf = order => order.who || kindOf(order).who;
const buyerName = order => CAST[whoOf(order)].name;
const orderEnds = order => order.due ?? order.id * ORDER_EVERY + ORDER_DAYS; // The first day it is gone. due: only a job has one
const orderOpen = (order, day = today()) => (order.due !== undefined || day >= order.id * ORDER_EVERY) && day < orderEnds(order);
const orderTakes = (order, batch) => kindOf(order).takes(order, batch);
// What has been delivered: grams, those times their quality, grams by strain, and the first batch of
// an order that wants them alike. Missing until something has.
const gotOf = order => order.got || { grams: 0, quality: 0, strains: {} };
const strainGrams = (order, strain) => gotOf(order).strains[strain] || 0;
const orderLeft = (order, batch) => order.kind === 'variety' ? order.size / VARIETY - strainGrams(order, batch.strain) : order.left;
// Most grams of a batch an order can take: the whole batch, or whole grams of it
const orderRoom = (order, batch) => batch.amount <= orderLeft(order, batch) ? batch.amount : floor(orderLeft(order, batch));
const partsDone = order => Object.values(gotOf(order).strains).filter(grams => order.size / VARIETY - grams < 1).length;
const orderDone = order => order.kind === 'variety' ? partsDone(order) >= VARIETY : order.left < 1;
const progressOf = order => order.kind === 'variety' ? `${partsDone(order)} of ${VARIETY} strains in` : `Room for ${floor(order.left)}g`;
const bonus = ({ premium }) => `${premium < 0 ? '−' : '+'}${money(abs(premium))}`; // On top of the base price

// An order after some of a batch has gone to it
function afterDelivery(order, batch, grams) {
    const got = gotOf(order);
    return {
        left: order.left - grams,
        got: {
            grams: got.grams + grams, quality: got.quality + grams * batch.quality,
            strains: { ...got.strains, [batch.strain]: strainGrams(order, batch.strain) + grams },
            ...(order.kind === 'batch' ? { first: got.first || { strain: batch.strain, quality: batch.quality } } : {})
        }
    };
}

// --- RESERVED STOCK ---
// Grams of a batch can be kept for an order or a job: batch.held is [{ order: its id, grams }], and missing
// when there is none. They are still in the batch, and still the player's: only a sale to anybody else
// cannot have them. Reserving is never needed, and changes no price, deadline or favor.
// trimHolds() is the one rule for what may stay reserved, and runs after everything that could change it:
// a sale, an order that is filled or runs out, and loading. So a job taken again starts with nothing kept.
const heldGrams = (batch, order = null) => (batch.held || []).reduce((sum, hold) => order === null || hold.order === order.id ? sum + hold.grams : sum, 0);
// What of a batch can go to this order, or to the base buyer: all but what is kept for others
const freeGrams = (batch, order = null) => max(0, batch.amount - heldGrams(batch) + (order ? heldGrams(batch, order) : 0));
const ordersOf = owner => [...(owner.market || []), ...EVERY_PLUG.map(({ id }) => (id === GRAY.id ? owner.plugs.gray : owner.plugs.buyers[id]).job).filter(Boolean)];

// Most grams of a batch that can still be reserved for an order, beside what is already
function reserveRoom(order, batch, owner = player) {
    if (!orderTakes(order, batch)) return 0;
    const kept = owner.harvestedWeed.filter(other => heldGrams(other, order) > 0);
    // Whatever is kept has to fit together, whichever of it is delivered first
    if (order.kind === 'batch' && !kept.every(other => other.strain === batch.strain && abs(other.quality - batch.quality) <= BATCH_SPREAD)) return 0;
    if (order.kind === 'variety') {
        const strains = new Set([...Object.keys(gotOf(order).strains), ...kept.map(({ strain }) => strain)]);
        if (!strains.has(batch.strain) && strains.size >= VARIETY) return 0;
    }
    const left = orderLeft(order, batch) - kept.reduce((sum, other) => order.kind !== 'variety' || other.strain === batch.strain ? sum + heldGrams(other, order) : sum, 0);
    const spare = batch.amount - heldGrams(batch);
    return max(0, spare <= left ? spare : floor(left));
}

function addHold(batch, order, grams) {
    const held = batch.held || [], same = held.find(hold => hold.order === order.id);
    if (same) same.grams += grams;
    else batch.held = [...held, { order: order.id, grams }];
}

// Every reservation again from nothing, as far as it is still good. Returns the grams let go.
function trimHolds(owner = player, day = today()) {
    const wanted = owner.harvestedWeed.flatMap(batch => (batch.held || []).map(hold => ({ batch, ...hold })));
    for (let batch of owner.harvestedWeed) delete batch.held;
    let freed = 0;
    for (let { batch, order: id, grams } of wanted) {
        const order = ordersOf(owner).find(other => other.id === id && orderOpen(other, day));
        const kept = order ? min(grams, reserveRoom(order, batch, owner)) : 0;
        if (kept > 0) addHold(batch, order, kept);
        freed += grams - kept;
    }
    return freed;
}

function savedHolds(held) {
    const good = (Array.isArray(held) ? held : []).filter(hold => hold !== null && typeof hold === 'object' &&
        (typeof hold.order === 'string' || Number.isSafeInteger(hold.order)) && Number.isFinite(hold.grams) && hold.grams > 0);
    return good.length ? { held: good.map(({ order, grams }) => ({ order, grams })) } : {};
}

const orderName = order => order.name || `${buyerName(order)}’s order`;
const heldWords = batch => batch.held.length > 1 ? `${heldGrams(batch)}g reserved` : `${heldGrams(batch)}g for ${buyerName(ordersOf(player).find(({ id }) => id === batch.held[0].order))}`;

// As much of a batch as the order still lacks
function reserveBatch({ id, order }) {
    const batch = batchOf(id), buyer = findOrder(order);
    const grams = batch && buyer ? reserveRoom(buyer, batch) : 0;
    const trouble = !batch ? 'That harvest has already been sold' : !buyer ? 'That order has ended'
        : grams > 0 ? null : orderTakes(buyer, batch) ? `Nothing more of it can be reserved for ${buyerName(buyer)}` : `${buyerName(buyer)} wants: ${kindOf(buyer).wants(buyer)}`;
    if (trouble) {
        addNotification(trouble, 'error');
        return false;
    }
    addHold(batch, buyer, grams);
    actionDone('confirm');
    addNotification(`[lock] ${grams}g of ${batch.strain} reserved for ${buyerName(buyer)}`, 'success');
    checkpoint();
    return true;
}

// order: whose grams to let go, or null for everybody's
function releaseBatch({ id, order = null }) {
    const batch = batchOf(id);
    const gone = (batch && batch.held || []).filter(hold => order === null || hold.order === order);
    if (!gone.length) return false;
    batch.held = batch.held.filter(hold => !gone.includes(hold));
    if (!batch.held.length) delete batch.held;
    actionDone('confirm');
    addNotification(`${gone.reduce((sum, { grams }) => sum + grams, 0)}g of ${batch.strain} released. Anybody can buy it`, 'success');
    checkpoint();
    return true;
}

// Why an order cannot have a batch, in a few words, or null when it can
function whyNot(order, batch) {
    const quality = floor(batch.quality), { first } = gotOf(order);
    if (orderTakes(order, batch)) return freeGrams(batch, order) > 0 ? null : heldWords(batch);
    if (order.kind === 'indoor' && batch.location !== 'indoor') return batch.location ? 'grown outdoors' : 'no record of where it grew';
    if (order.kind === 'strain') return `not ${order.strain}`;
    if (order.kind === 'frost') return 'not FROST+';
    if (order.kind === 'value') return `base price ${money(batch.price)}, over ${money(order.cap)}`;
    if (order.kind === 'variety') return strainGrams(order, batch.strain) > 0 ? 'has all it wants of it' : `has its ${VARIETY} strains`;
    if (batch.quality < order.quality) return `${quality}%, needs ${order.quality}%`;
    return batch.strain !== first.strain ? `not ${first.strain}` : `${quality}%, not within ${BATCH_SPREAD}% of ${floor(first.quality)}%`;
}

// What is in stock for an order, kept for it or for nobody: { grams, batches }
function onHand(order) {
    let batches = player.harvestedWeed.filter(batch => whyNot(order, batch) === null);
    const sum = list => list.reduce((total, batch) => total + freeGrams(batch, order), 0);
    if (order.kind === 'variety') { // No more of a strain than its part, and no more strains than it takes
        const has = Object.keys(gotOf(order).strains);
        const parts = [...new Set(batches.map(({ strain }) => strain))].map(strain => {
            const list = batches.filter(batch => batch.strain === strain);
            return { list, kept: list.some(batch => heldGrams(batch, order) > 0), old: has.includes(strain), grams: min(sum(list), orderLeft(order, list[0])) };
        }).sort((a, b) => b.old - a.old || b.kept - a.kept || b.grams - a.grams);
        const used = parts.slice(0, parts.filter(({ old }) => old).length + VARIETY - has.length);
        return { grams: used.reduce((total, { grams }) => total + grams, 0), batches: used.flatMap(({ list }) => list) };
    }
    if (order.kind === 'batch' && !gotOf(order).first) { // The most that is alike
        const kept = batches.filter(batch => heldGrams(batch, order) > 0);
        batches = (kept.length ? kept : batches).map(one => batches.filter(other => other.strain === one.strain && abs(other.quality - one.quality) <= BATCH_SPREAD))
            .sort((a, b) => sum(b) - sum(a))[0] || [];
    }
    return { grams: sum(batches), batches };
}

// How an order stands: what is delivered, what is in stock for it, and what has still to be grown
function standing(order) {
    const left = max(0, floor(order.left)), { grams, batches } = onHand(order);
    const held = player.harvestedWeed.reduce((sum, batch) => sum + heldGrams(batch, order), 0);
    const short = max(0, ceil(left - grams));
    // The batch that comes closest, when there is not enough
    const rank = batch => (order.kind === 'indoor' && batch.location !== 'indoor' ? 0 : 1000) + batch.quality;
    const near = short > 0 && player.harvestedWeed.filter(batch => !batches.includes(batch)).sort((a, b) => rank(b) - rank(a))[0];
    return { left, grams, held, short, got: round(order.size - order.left), batches: batches.length,
        near: near ? `${near.strain}: ${whyNot(order, near) || 'does not match the rest'}` : null };
}

// Repeatable 0..1 numbers from text
function textDice(text) {
    let state = 2166136261;
    for (let i = 0; i < text.length; i++) state = Math.imul(state ^ text.charCodeAt(i), 16777619);
    return () => {
        state = (state + 0x6D2B79F5) | 0;
        let v = Math.imul(state ^ (state >>> 15), 1 | state);
        v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v;
        return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
    };
}

// other: who has the order that is open beside it. In a save from before there were six buyers that
// may be the same one, and then the next buyer takes this turn. frost: FROST+ has been harvested.
function makeOrder(id, run, strains, other, frost) {
    const first = floor(textDice(`${run}:buyers`)() * PLUGS.length);
    const turn = id + 1 + first; // The first order of a run is number -1
    const { id: who } = [turn, turn + 1].map(n => PLUGS[n % PLUGS.length]).find(buyer => buyer.id !== other);
    const roll = textDice(`${run}:order:${id}`);
    const pick = list => list[floor(roll() * list.length)];
    const size = 40 + 10 * floor(roll() * 9); // 40g to 120g, less than a good harvest
    const kind = who === 'june' && !(frost && roll() < 0.5) ? 'bulk' : { darnell: 'grade', sunny: 'strain', june: 'frost', marty: 'value', nina: 'indoor', trent: 'batch' }[who];
    const order = { id, kind, premium: 0, size, left: size };
    if (kind === 'grade') {
        order.quality = pick([85, 90, 95]);
        order.premium = { 85: 2, 90: 3, 95: 4 }[order.quality];
    } else if (kind === 'indoor') { // Asks for two things, so it pays more than for quality alone
        order.quality = pick([85, 90, 95]);
        order.premium = { 85: 3, 90: 5, 95: 7 }[order.quality];
    } else if (kind === 'strain') {
        order.strain = pick(strains);
        order.premium = max(2, round(strainDatabase[order.strain].price * (0.1 + roll() * 0.05)));
    } else if (kind === 'batch') {
        order.quality = pick([75, 80, 85]);
        order.premium = { 75: 2, 80: 3, 85: 4 }[order.quality];
    } else if (kind === 'bulk') { // The biggest: a harvest or two
        order.quality = 60;
        order.size = order.left = size + 120;
        order.premium = pick([2, 3]);
    } else if (kind === 'value') {
        order.cap = 25;
        order.premium = pick([1, 2]);
    } else {
        order.premium = pick([3, 4, 5]);
    }
    return order;
}

// Close orders that have run out and open those that are due. Returns whether anything changed.
function refreshMarket() {
    if (runId === null) return false;
    const newest = floor(today() / ORDER_EVERY);
    const before = player.market || [];
    let changed = settleJobs() || !player.market;
    // An order keeps its place on the screen while the other one is replaced
    const orders = [];
    for (let id of [newest - 1, newest]) {
        const open = before.find(order => order.id === id);
        if (!open) changed = true;
        const beside = orders[0] || before.find(order => order.id === newest);
        orders.push(open || makeOrder(id, runId, player.unlockedStrains, beside && whoOf(beside), frostPlusStrains(player).length > 0));
    }
    player.market = orders.sort((a, b) => (a.id & 1) - (b.id & 1));
    const freed = trimHolds();
    if (freed > 0) addNotification(`[lock] ${freed}g is no longer reserved: that order has closed`, 'info');
    return changed || freed > 0;
}

// The orders in a save that are whole. Any other is made again.
function savedMarket(list) {
    const graded = ['grade', 'indoor', 'bulk', 'batch'];
    const good = o => o !== null && typeof o === 'object' && Number.isSafeInteger(o.id) && o.kind !== 'variety' && ORDER_KINDS.some(({ kind }) => kind === o.kind) &&
        Number.isInteger(o.premium) && o.premium > 0 && o.premium <= 100 && Number.isInteger(o.size) && o.size > 0 && o.size <= 240 &&
        Number.isFinite(o.left) && o.left >= 0 && o.left <= o.size &&
        (!graded.includes(o.kind) || Number.isFinite(o.quality)) && (o.kind !== 'value' || Number.isFinite(o.cap)) &&
        (o.kind !== 'strain' || (typeof o.strain === 'string' && Object.hasOwn(strainDatabase, o.strain)));
    return (Array.isArray(list) ? list : []).filter(good).map(({ id, kind, strain, quality, cap, premium, size, left, got }) =>
        ({ id, kind, premium, size, left, ...(graded.includes(kind) ? { quality } : kind === 'strain' ? { strain } : kind === 'value' ? { cap } : {}), ...(savedGot(got) ? { got: savedGot(got) } : {}) }));
}

// By its number, or a job by its name
const findOrder = id => (typeof id === 'string' ? openJobs() : player.market || []).find(order => order.id === id && orderOpen(order));
const daysLeft = order => {
    const days = orderEnds(order) - today();
    return days <= 1 ? 'last day' : `${days} days left`;
};

// The buyer picked on the market tab: the id of an order or a job, or null for the base buyer. It stays on an
// order that has ended until the player picks again, so that no button changes its price by itself.
let marketBuyer = null;

let storeTab = 'supplies'; // 'supplies', 'seeds', 'upgrades', 'sell', or 'plugs', which is behind the last
// The part of a batch being weighed out: { id, grams, amount, price }, or null. amount and price are
// the batch as the player saw it, and must still be true when the sale is made. A sale to a market
// order adds { order, premium, room }: its id, what it pays on top, and the most it can take.
let saleDraft = null;

function openStore() {
    saleDraft = null;
    marketBuyer = null;
    helloDue = true;
    if (storeTab === 'plugs') storeTab = 'sell';
    refreshMarket();
    gameState = 'shop';
    storyDid('store');
}

// --- Transactions ---
// Every purchase and sale goes through one of these, which checks everything again before changing
// anything, and returns whether it happened.

// trouble: a reason this cannot be bought, or null
function purchase(cost, trouble, give, message) {
    const short = cost - player.money;
    if (trouble || short > 0) {
        addNotification(trouble || `You need ${money(short)} more`, 'error');
        return false;
    }
    player.money -= cost;
    give(player.inventory);
    actionDone('confirm');
    addNotification(message(), 'success');
    recordAchievement(); // Saves the run
    return true;
}

function buySupply(item) {
    const [shelf, key] = item.stock(player.inventory);
    return purchase(item.cost, null, () => { shelf[key] += item.pack; },
        () => `Bought ${item.pack} ${item.unit} of ${item.name.toLowerCase()}. You have ${floor(shelf[key])}.`);
}

// Store seeds are always ordinary: FROST+ has to be earned in the field
function buySeed(name) {
    return purchase(seedPrice(name), player.unlockedStrains.includes(name) ? null : strainDatabase[name].secret ? 'That seed is not in stock' : `Breed ${name} before you can restock it`,
        inv => inv.seeds.push({ strain: name, gender: null, quality: 1 }), () => `Bought a ${name} seed. You have ${seedsOf(name)}.`);
}

// The upgrade that has to be bought before this one, or null
const upgradeBefore = item => UPGRADES.find(other => other.id === item.needs && !other.owned(player.inventory)) || null;

function buyUpgrade(item) {
    const first = upgradeBefore(item);
    return purchase(item.cost, item.owned(player.inventory) ? `You already own ${item.name.toLowerCase()}` : first ? `Buy the ${first.name.toLowerCase()} first` : null,
        item.give, () => `${item.name} bought. ${item.effect}`);
}

const seedsOf = name => player.inventory.seeds.filter(seed => seed.strain === name).length;
const batchOf = id => player.harvestedWeed.find(batch => batch.id === id);

// sale: { id, grams, amount, price }, with the last two as shown when the player agreed to it, and
// { order, premium } for a sale to a market order. Whole grams, or everything in the batch.
function sellBatch({ id, grams, amount, price, order = null, premium = 0 }) {
    const batch = batchOf(id);
    const all = batch && grams === batch.amount;
    const buyer = order === null ? null : findOrder(order);
    const free = batch ? freeGrams(batch, buyer) : 0;
    const trouble = !batch ? 'That harvest has already been sold'
        : batch.amount !== amount || batch.price !== price ? 'That harvest has changed. Check it and try again'
        : !(grams > 0) || (!all && grams !== free && !(Number.isInteger(grams) && grams < batch.amount)) ? 'Choose an amount you have in stock'
        : order === null ? (premium ? 'Choose a buyer' : null)
        : !buyer ? `That order has ended. The base buyer pays ${money(price)}/g`
        : buyer.premium !== premium ? 'That offer has changed. Check it and try again'
        : !orderTakes(buyer, batch) ? `${buyerName(buyer)} wants: ${kindOf(buyer).wants(buyer)}`
        : grams > orderLeft(buyer, batch) ? (orderLeft(buyer, batch) >= 1 ? `That order only has room for ${floor(orderLeft(buyer, batch))}g` : 'That order is already full')
        : null;
    const kept = !trouble && grams > free ? `Only ${free}g can be sold: ${heldWords(batch)}. Release it first` : trouble;
    if (kept) {
        addNotification(kept, 'error');
        return false;
    }
    const payout = grams * (batch.price + premium);
    if (all) player.harvestedWeed = player.harvestedWeed.filter(other => other !== batch);
    else {
        batch.amount -= grams;
        const own = buyer && (batch.held || []).find(hold => hold.order === buyer.id); // What was kept for this buyer goes first
        if (own) own.grams = max(0, own.grams - grams);
    }
    const open = !!buyer && !orderDone(buyer);
    if (buyer) Object.assign(buyer, afterDelivery(buyer, batch, grams));
    const part = open && orderDone(buyer); // All that it asked for so far
    const filled = part && buyer.last !== false;
    let news = [];
    if (buyer) {
        if (buyer.kind === 'indoor' && player.journal.indoor === null) {
            player.journal.indoor = today();
            logJournal({ kind: 'indoor', strain: batch.strain, quality: floor(batch.quality) });
            addNotification('[quality] Field Journal goal complete: a premium indoor batch', 'success');
        }
        if (filled) logJournal({ kind: 'order', strain: batch.strain, buyer: buyer.kind, size: buyer.size, who: whoOf(buyer) });
        news = creditPlug(buyer, part, batch.strain);
        if (filled) storyDid('reliable');
        if (buyer.kind === 'grade' || buyer.kind === 'indoor') storyDid('quality');
    }
    const freed = trimHolds();
    if (freed > 0) news.push(`[lock] ${freed}g more was reserved than is wanted now. It is released`);
    if (!STARTER_STRAINS.includes(batch.strain)) storyDid('rare');
    player.money += payout;
    actionDone('sale');
    addNotification(`[cash] Sold ${grams}g for ${money(payout)}!${all ? '' : ` ${batch.amount}g left.`}`, 'success', { strain: batch.strain });
    for (let line of news) addNotification(line, 'success');
    storyDid('sale');
    recordAchievement({ sales: 1, salesTotal: payout, premiumSales: premium > 0 ? 1 : 0, ordersFilled: filled ? 1 : 0 }); // Saves the cash, stock, order and favor together
    return true;
}

// --- Screen ---
function drawShop() {
    push();
    drawMenuBackdrop();
    buttons = [];
    textFont(UI_FONT);

    const m = metrics();
    const selling = storeTab === 'sell';
    if (storeTab === 'plugs') {
        const room = drawHeader('The Plugs', `Day ${today()} • ${PLUGS.filter(({ id }) => plugOf(id).loyal !== null).length} of ${PLUGS.length} loyal`);
        drawPlugs({ ...room, h: room.h - m.btn - m.gap });
        pop();
        return;
    }
    const area = drawHeader(selling ? 'Harvest Market' : 'Farm Store', `${selling ? `Day ${today()} • ` : ''}[cash] Cash: ${money(player.money)}`);
    const used = drawTabs(area.y, [
        { id: 'supplies', label: '[supplies] Supplies' }, { id: 'seeds', label: '[seeds] Seeds' }, { id: 'upgrades', label: '[upgrade] Upgrades' }, { id: 'sell', label: '[sell] Market' }
    ], storeTab, id => {
        storeTab = id;
        saleDraft = marketBuyer = null;
    });
    area.y += used;
    area.h -= used + m.btn + m.gap;
    if (saleDraft && !batchOf(saleDraft.id)) saleDraft = null;
    if (saleDraft) drawSaleDraft(area);
    else ({ supplies: drawSupplies, seeds: drawSeedStock, upgrades: drawUpgrades, sell: drawMarket })[storeTab](area);
    pop();
}

function drawStoreFooter(grid, page) {
    drawFooter(grid, page, 'store-' + storeTab, { label: '[back] Back', action: () => {
        playButtonSFX('close');
        gameState = 'growing';
    } });
}

// Buy button for something at this cost: says how much is missing when there is not enough cash
function buyButton(x, y, w, id, cost, label, run) {
    const short = cost - player.money;
    const btn = new Button(x, y, w, metrics().btn, short > 0 ? `[cash] Need ${money(short)} more` : label,
        short > 0 ? () => addNotification(`You need ${money(short)} more`, 'error') : run, 'primary', id);
    btn.dimmed = btn.locked = short > 0;
    buttons.push(btn);
}

function drawSupplies(area) {
    const m = metrics();
    const grid = gridLayout(area, SUPPLIES.length, min(190 * m.k, (area.w - m.gap) / 2), 100 * m.k, 280 * m.k, 150 * m.k);
    const { page, items } = pageOf('store-supplies', SUPPLIES.length, grid);
    const inset = 8 * m.k;
    for (let { index, cell: r } of items) {
        const item = SUPPLIES[index];
        const [shelf, key] = item.stock(player.inventory);
        const btnY = r.y + r.h - m.btn - 6;
        const infoH = btnY - r.y - 4;
        const iconW = min(infoH * 0.66, r.w * 0.24, 44 * m.k);
        drawCard(r);
        drawMenuIcon(item.icon, r.x + inset + iconW / 2, r.y + 3 + infoH / 2, iconW, UI.brass);
        textAlign(LEFT, CENTER);
        fill(...UI.ink);
        const x = r.x + inset + iconW + 9 * m.k, w = r.x + r.w - inset - x;
        textStyle(BOLD);
        fitText(item.name, x, r.y + 3 + infoH * 0.2, w, min(15 * m.k, infoH * 0.32));
        textStyle(NORMAL);
        const size = min(13 * m.k, infoH * 0.28);
        drawStat('You have', `${floor(shelf[key])}`, x, r.y + 3 + infoH * 0.53, w, size);
        drawStat('Pack', `${item.pack} ${item.unit}`, x, r.y + 3 + infoH * 0.83, w, size);
        buyButton(r.x + inset, btnY, r.w - inset * 2, 'buy-' + index, item.cost, `[buy] Buy ${money(item.cost)}`, () => buySupply(item));
    }
    drawStoreFooter(grid, page);
}

function drawSeedStock(area) {
    const m = metrics();
    const all = strainsKnown(player);
    const inStock = name => player.unlockedStrains.includes(name);
    const shown = [...all.filter(inStock), ...all.filter(name => !inStock(name))];
    const cardW = (m.short || m.portrait ? 150 : 175) * m.k;
    const grid = gridLayout(area, shown.length, cardW, 160 * m.k, 250 * m.k, 250 * m.k);
    const { page, items } = pageOf('store-seeds', shown.length, grid);
    for (let { index, cell } of items) {
        const name = shown[index];
        const cost = seedPrice(name), short = cost - player.money, have = seedsOf(name);
        drawStrainCard(cell, inStock(name) ? {
            screen: 'store', name, action: {
                label: short > 0 ? `[cash] Need ${money(short)} more` : `[buy] Buy ${money(cost)}`, note: `1 seed • You have ${have}`,
                dimmed: short > 0, id: 'seed-' + name, run: () => buySeed(name)
            }
        } : { screen: 'store', name, locked: true, art: true, title: name, hint: `Not in stock until you breed it yourself. ${recipeHint(name)}.` });
    }
    drawStoreFooter(grid, page);
}

function drawUpgrades(area) {
    const m = metrics();
    const grid = gridLayout(area, UPGRADES.length, 250 * m.k, 150 * m.k, 400 * m.k, 230 * m.k);
    const { page, items } = pageOf('store-upgrades', UPGRADES.length, grid);
    const inset = 10 * m.k;
    for (let { index, cell: r } of items) {
        const item = UPGRADES[index];
        const owned = item.owned(player.inventory);
        const w = r.w - inset * 2;
        const nameH = 30 * m.k, statH = 19 * m.k;
        const btnY = r.y + r.h - m.btn - 7;
        drawCard(r, owned ? 'done' : 'plain');
        textAlign(LEFT, CENTER);
        textStyle(BOLD);
        fill(...UI.ink);
        const iconW = 22 * m.k;
        drawMenuIcon(item.icon, r.x + inset + iconW / 2, r.y + nameH / 2 + 3, iconW, UI.brass);
        fitText(item.name, r.x + inset + iconW + 7 * m.k, r.y + nameH / 2 + 2, w * 0.68 - iconW - 7 * m.k, 17 * m.k);
        textAlign(RIGHT, CENTER);
        fill(...UI.brass);
        fitText(money(item.cost), r.x + r.w - inset, r.y + nameH / 2 + 2, w * 0.3, 17 * m.k);
        textStyle(NORMAL);
        fill(...UI.ink);
        const effectH = btnY - r.y - nameH - statH - 5; // The shortest windows leave it to the question asked before buying
        if (effectH >= 22 * m.k) fitParagraph(item.effect, { x: r.x + inset, y: r.y + nameH, w, h: effectH }, 14 * m.k, 9, LEFT);
        drawStat('Works', upgradePlace(item), r.x + inset, btnY - 4 - statH / 2, w, 13 * m.k);
        if (owned) {
            const btn = new Button(r.x + inset, btnY, w, m.btn, '[done] Owned', () => {}, 'primary', 'upgrade-' + item.id);
            btn.enabled = false;
            btn.done = true;
            buttons.push(btn);
        } else if (upgradeBefore(item)) {
            const { name } = upgradeBefore(item);
            const btn = new Button(r.x + inset, btnY, w, m.btn, `[lock] Needs ${name.toLowerCase()}`, () => addNotification(`Buy the ${name.toLowerCase()} first`, 'error'), 'primary', 'upgrade-' + item.id);
            btn.dimmed = btn.locked = true;
            buttons.push(btn);
        } else buyButton(r.x + inset, btnY, w, 'upgrade-' + item.id, item.cost, '[buy] Buy', () => confirmUpgrade(item));
    }
    drawStoreFooter(grid, page);
}

const upgradePlace = item => !item.place ? 'indoors and outdoors' : `${item.place}s${item.place === growLocation ? ', where you are' : ` only, you are ${growLocation}s`}`;

function confirmUpgrade(item) {
    openModal({
        title: `Buy ${item.name.toLowerCase()}?`,
        text: `${item.effect} Bought once, and yours for the rest of this game.`,
        rows: [['Works', upgradePlace(item)], ...(item.water ? [['Water', item.water]] : []), ['Price', money(item.cost)], ['Cash after', money(player.money - item.cost)]],
        confirm: `[buy] Buy for ${money(item.cost)}`, run: () => buyUpgrade(item), focusAfter: 'escape'
    });
}

// Badge and facts of a batch
// order: the market order it would be sold to, if any
function drawBatch(batch, r, order) {
    const m = metrics();
    const badge = min(r.h, r.w * 0.3, 84 * m.k);
    drawStrainBadge(batch.strain, r.x + badge / 2, r.y + r.h / 2, badge);
    const x = r.x + badge + 8 * m.k, w = r.x + r.w - x;
    const lineH = min(r.h / 3, 20 * m.k), y = r.y + r.h / 2;
    textAlign(LEFT, CENTER);
    textStyle(BOLD);
    fill(...UI.ink);
    fitText(batch.strain, x, y - lineH, w, min(15 * m.k, lineH * 0.9));
    textStyle(NORMAL);
    const size = min(13 * m.k, lineH * 0.8);
    let left = x;
    if (batch.frostPlus) {
        const tagW = min(58 * m.k, w * 0.4);
        drawFrostPlusTag(x + tagW / 2, y, tagW, lineH * 0.88);
        left += tagW + 6;
    }
    fill(...UI.soft);
    fitText(`${batch.location ? `[${batch.location}] ${batch.location === 'indoor' ? 'Indoor' : 'Outdoor'} • ` : ''}Quality ${floor(batch.quality)}%`, left, y, x + w - left, size);
    fitText(`${batch.amount}g${batch.held ? ` (${heldWords(batch)})` : ''} at ${money(batch.price)}${order ? ` ${bonus(order).replace(/^./, '$& ')}` : ''}/g`, x, y + lineH, w, size);
}

// The buyers, then the harvest at what the picked buyer pays for it: side by side in landscape
function drawMarket(area) {
    const m = metrics();
    const lines = 4; // Of text on an order
    const job = typeof marketBuyer === 'string' && findOrder(marketBuyer); // Picked on The Plugs: it has the place to itself
    const cards = [null, ...(job ? [job] : player.market.filter(order => orderOpen(order)))];
    const baseW = w => w * 0.6 - m.gap / 2;
    const plugsButton = (x, y, w) => buttons.push(new Button(x + baseW(w) + m.gap, y, w - baseW(w) - m.gap, m.btn, `[order] Plugs${openJobs().length ? ` (${openJobs().length})` : ''}`, () => {
        playButtonSFX();
        storeTab = 'plugs';
        marketBuyer = null;
    }, 'secondary', 'plugs'));
    const gap = m.gap;
    if (m.portrait) {
        const baseH = m.btn, orderH = min(area.h * 0.28, 24 * m.k * lines);
        const w = (area.w - gap) / 2;
        cards.forEach((order, i) => drawBuyer(order, order
            ? { x: area.x + (i - 1) * (w + gap), y: area.y + baseH + gap, w: job ? area.w : w, h: orderH }
            : { x: area.x, y: area.y, w: baseW(area.w), h: baseH }));
        plugsButton(area.x, area.y, area.w);
        const used = baseH + orderH + gap * 2;
        drawSellList({ ...area, y: area.y + used, h: area.h - used });
        return;
    }
    const w = min(area.w * 0.42, 330 * m.k);
    const baseH = m.btn, orderH = min((area.h - baseH - gap * 2) / 2, 26 * m.k * lines);
    const top = area.y + (area.h - baseH - (orderH + gap) * 2) / 2;
    cards.forEach((order, i) => drawBuyer(order, order
        ? { x: area.x, y: top + baseH + gap + (i - 1) * (orderH + gap), w, h: job ? min(orderH * 2 + gap, 104 * m.k) : orderH }
        : { x: area.x, y: top, w: baseW(w), h: baseH }));
    plugsButton(area.x, top, w);
    drawSellList({ ...area, x: area.x + w + gap, w: area.w - w - gap });
}

// One buyer to pick. order: a market order or a job, or null for the base buyer
function drawBuyer(order, r) {
    const m = metrics();
    const id = order ? order.id : null;
    const picked = marketBuyer === id;
    const full = order && orderDone(order);
    const fits = order ? player.harvestedWeed.filter(batch => whyNot(order, batch) === null).length : 0;
    const held = order ? player.harvestedWeed.reduce((sum, batch) => sum + heldGrams(batch, order), 0) : 0;
    const inset = 8 * m.k;
    let x = r.x + inset, w = r.w - inset * 2;
    push();
    onPaper(() => {
        drawCard(r, picked ? 'picked' : 'plain');
        const tight = m.short && !m.portrait; // What fits shares a line with what is wanted
        const terse = tight && r.h < 42 * m.k; // The shortest windows: no room for how much and how long
        const rows = !order ? 1 : terse ? 2 : tight ? 3 : 4;
        const rowH = (r.h - 6) / rows;
        const y = i => r.y + 3 + rowH * (i + 0.5);
        const size = min(13 * m.k, rowH * 0.8);
        // Who it is: beside every line, or only the first when the card is narrow
        const named = order && order.kind === 'strain';
        const wide = r.w >= 220 * m.k;
        const face = !order ? 0 : wide ? min(r.h - 8, 54 * m.k) : min(26 * m.k, rowH);
        if (order) drawPerson(whoOf(order), { x, y: wide ? r.y + (r.h - face) / 2 : max(r.y + 2, y(0) - face / 2), w: face, h: face }, true);
        const lead = face && face + 6;
        if (wide) {
            x += lead;
            w -= lead;
        }
        const nameX = wide ? 0 : lead;
        const nameW = w - nameX - (picked ? 6 * m.k : 0), nameSize = min(15 * m.k, rowH * 0.85);
        textSize(nameSize);
        const title = order && CAST[whoOf(order)].title;
        drawStat(!order ? (wide ? '[buyer] Base buyer, 21+' : 'Base, 21+') : textWidth(title) * 1.1 < nameW - 52 * m.k ? title : buyerName(order),
            order ? `${bonus(order)}/g` : wide ? 'No limit' : 'Any', x + nameX, y(0), nameW, nameSize);
        if (order) {
            textStyle(NORMAL);
            textSize(9);
            const wish = kindOf(order).wants(order);
            const badge = named ? min(rowH, 22 * m.k) : 0;
            if (named) drawStrainBadge(order.strain, x + badge / 2, y(1), badge);
            const wx = x + (badge && badge + 4), ww = w - (badge && badge + 4);
            const wants = named && textWidth(wish) > ww ? order.strain : wish; // The name matters more than 'only'
            textAlign(LEFT, CENTER);
            fill(...UI.ink);
            if (tight) drawStat(wants, full ? '[done] full' : fits ? `[check] ${fits} fit${fits === 1 ? 's' : ''}` : '[cross] none fit', wx, y(1), ww, size);
            else fitText(wants, wx, y(1), ww, size);
            if (!terse) drawStat(full ? '[done] Order full' : `[order] ${progressOf(order)}${held > 0 ? `, ${held}g reserved` : ''}`, daysLeft(order), x, y(2), w, size);
        }
        if (order && !tight) {
            textStyle(BOLD);
            textAlign(LEFT, CENTER);
            fill(...(fits && !full ? UI.sage : UI.soft));
            fitText(full ? 'Nothing more wanted' : fits ? `[check] ${fits} of your batches fit${fits === 1 ? 's' : ''}` : '[cross] None of your harvest fits', x, y(3), w, size);
        }
    });
    pop();
    if (picked) drawStateMark(r.x + r.w, r.y, 'check');
    const btn = new Button(r.x, r.y, r.w, r.h, '', () => {
        playButtonSFX();
        marketBuyer = id;
        pageAnchors['store-sell'] = 0;
    }, 'quiet', 'buyer-' + (order ? id : 'base'));
    btn.ghost = true;
    buttons.push(btn);
}

function drawSellList(area) {
    const m = metrics();
    const order = marketBuyer === null ? null : findOrder(marketBuyer);
    const stock = [...player.harvestedWeed];
    if (order) stock.sort((a, b) => !whyNot(order, b) - !whyNot(order, a)); // What fits comes first
    const ended = marketBuyer !== null && !order;
    const grid = gridLayout(area, stock.length, min((order || stock.some(({ held }) => held) ? 310 : 265) * m.k, area.w), 103 * m.k, 460 * m.k, 130 * m.k); // Wider with a third button
    const { page, items } = pageOf('store-sell', stock.length, grid);
    if (!stock.length) {
        fill(...UI.ink);
        fitParagraph('Nothing to sell yet. Harvest a female plant first!', area, 18 * m.k);
    }
    const inset = 7 * m.k;
    for (let { index, cell: r } of items) {
        const batch = stock[index];
        const { id, amount, price } = batch;
        const btnY = r.y + r.h - m.btn - 5;
        const takes = order && orderTakes(order, batch);
        const free = freeGrams(batch, order);
        const room = !order ? free : takes ? min(free, orderRoom(order, batch)) : 0;
        const sale = { id, amount, price, room, ...(order ? { order: order.id, premium: order.premium } : {}) };
        drawCard(r);
        drawBatch(batch, { x: r.x + inset, y: r.y + 4, w: r.w - inset * 2, h: btnY - r.y - 8 }, takes ? order : null);
        // Kept for the buyer picked, or for anybody when that is why there is nothing to sell
        const mine = order ? heldGrams(batch, order) : heldGrams(batch);
        const release = mine > 0 ? [`[cross] Release ${mine}g`, { id, order: order && order.id }] : free <= 0 && batch.held ? [`[cross] Release: ${heldWords(batch)}`, { id }] : null;
        const why = ended ? (typeof marketBuyer === 'string' ? '[done] Job closed. Pick a buyer' : '[recent] Order ended. Pick a buyer') : order && !takes ? `[cross] No: ${whyNot(order, batch)}`
            : order && room <= 0 && free > 0 ? '[order] Order full' : '';
        const row = [];
        const add = (label, action, look, key) => {
            row.push(new Button(0, btnY, 0, m.btn, label, action, look, key));
            return row[row.length - 1];
        };
        if (why) add(why, () => {}, 'secondary', 'sell-' + id).enabled = false;
        else {
            if (room > 0) add('[part] Sell part', () => {
                playButtonSFX();
                saleDraft = { ...sale, grams: ceil(room / 2) };
            }, 'secondary', 'part-' + id).enabled = room > 1;
            const more = order ? reserveRoom(order, batch) : 0;
            if (release) add(release[0], () => releaseBatch(release[1]), 'secondary', 'hold-' + id);
            else if (more > 0) add(`[lock] Reserve ${more}g`, () => reserveBatch({ id, order: order.id }), 'secondary', 'hold-' + id);
            if (room > 0) add(`[sell] Sell ${room < amount ? `${room}g` : 'all'} ${money(room * (price + (order ? order.premium : 0)))}`,
                () => sellBatch({ ...sale, grams: room }), 'primary', 'sell-' + id);
        }
        const w = (r.w - inset * 2 - m.gap * (row.length - 1)) / row.length;
        row.forEach((btn, i) => Object.assign(btn, { x: r.x + inset + i * (w + m.gap), w }));
        buttons.push(...(why ? row : matchButtons(row)));
    }
    drawStoreFooter(grid, page);
}

// Weigh out part of a batch, with what it pays and what stays shown before it is sold. The clock
// runs on here, so a market order can end or fill before the player agrees.
function drawSaleDraft(area) {
    const m = metrics();
    const draft = saleDraft;
    const limit = draft.room ?? draft.amount;
    const rate = draft.price + (draft.premium || 0);
    const order = draft.order === undefined ? null : findOrder(draft.order);
    const ended = draft.order !== undefined && !order;
    const w = min(area.w, 660 * m.k), h = min(area.h, (m.portrait ? 400 : 240) * m.k);
    const r = { x: area.x + (area.w - w) / 2, y: area.y + (area.h - h) / 2, w, h };
    const inset = 10 * m.k;
    drawCard(r);
    const halfW = m.portrait ? w - inset * 2 : (w - inset * 3) / 2;
    const halfH = m.portrait ? (h - inset * 3) / 2 : h - inset * 2;
    const info = { x: r.x + inset, y: r.y + inset, w: halfW, h: halfH };
    const pick = m.portrait ? { ...info, y: info.y + halfH + inset } : { ...info, x: info.x + halfW + inset };

    const batchH = min(66 * m.k, info.h * 0.42);
    const batch = batchOf(draft.id);
    drawBatch(batch, { ...info, h: batchH }, order);
    const rows = [['Selling', `${draft.grams}g`],
        ['You get', money(draft.grams * rate) + (order ? ` (${money(draft.grams * abs(draft.premium))} ${draft.premium < 0 ? 'less' : 'extra'})` : '')],
        ['Left in stock', `${draft.amount - draft.grams}g`]];
    if (freeGrams(batch, order) < batch.amount) rows.push(['Reserved', heldWords(batch)]); // Not draft.amount, which it may no longer have
    if (order) rows.push([buyerName(order), `${progressOf(order).toLowerCase()}, ${daysLeft(order)}`]);
    if (ended) rows.push(['Order', 'has ended']);
    const rowH = min(30 * m.k, (info.h - batchH - 4) / rows.length);
    rows.forEach(([label, value], i) => drawStat(label, value, info.x, info.y + batchH + 4 + rowH * (i + 0.5), info.w, min(16 * m.k, rowH * 0.75)));

    const bigH = pick.h - (m.btn + m.gap) * 2;
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    fill(...UI.brass);
    if (bigH >= 16 * m.k) fitText(`${draft.grams}g`, pick.x + pick.w / 2, pick.y + bigH / 2, pick.w, min(38 * m.k, bigH * 0.8));
    const set = grams => () => {
        playButtonSFX();
        saleDraft = { ...draft, grams: grams >= limit ? limit : max(1, floor(grams)) };
    };
    const row = (y, list) => list.forEach(([id, label, grams], i) => {
        const bw = (pick.w - m.gap * (list.length - 1)) / list.length;
        const btn = new Button(pick.x + i * (bw + m.gap), y, bw, m.btn, label, set(grams), 'secondary', 'grams' + id);
        btn.enabled = grams > draft.grams ? draft.grams < limit : draft.grams > 1 || grams === draft.grams;
        btn.selected = !/^[+-]/.test(id) && draft.grams === (grams >= limit ? limit : max(1, floor(grams)));
        buttons.push(btn);
    });
    row(pick.y + bigH + m.gap, [-10, -1, 1, 10].map(step => [step > 0 ? '+' + step : `${step}`, step > 0 ? `+${step}` : `−${-step}`, draft.grams + step]));
    row(pick.y + bigH + m.gap * 2 + m.btn, [25, 50, 75, 100].map(share => [`${share}%`, share < 100 ? `${share}%` : limit < draft.amount ? 'Max' : 'All', limit * share / 100]));

    drawFooter(null, 0, 'store-part', { label: '[back] Back', action: () => {
        playButtonSFX('close');
        saleDraft = null;
    } }, {
        id: 'sale-commit', label: ended ? '[recent] Order ended' : `[sell] Sell ${draft.grams}g for ${money(draft.grams * rate)}`, dimmed: ended, action: () => {
            saleDraft = null;
            sellBatch(draft);
        }
    });
}

// === THE PLUGS AT WORK ===
// Who they are and how favor is counted is near the top, under THE PLUGS
const plugOf = id => id === GRAY.id ? player.plugs.gray : player.plugs.buyers[id];
const EVERY_PLUG = [...PLUGS, GRAY];
// The job a buyer has to give, by what is known of them
const jobOf = (plug, state = plugOf(plug.id)) => plug.again && state.done !== null ? plug.again : plug.job;
const favorNeeded = state => max(0, FAVOR.loyal - state.favor);

function newPlugs() {
    const blank = () => ({ met: null, favor: 0, loyal: null, done: null, missed: null, job: null });
    return { buyers: Object.fromEntries(PLUGS.map(({ id }) => [id, blank()])), gray: blank(), recent: [], invite: null };
}

// A job as an order the Market can sell to. part: 0, or 1 once its first part is in
function makeJob(who, job, taken, part = 0) {
    const { id, name, kind, days, then, ...rest } = job;
    const terms = part ? { ...rest, ...then } : rest;
    return { id, who, name, kind, ...terms, left: terms.size, taken, due: taken + days, part, last: part === 1 || !then };
}

const openJobs = () => EVERY_PLUG.map(({ id }) => plugOf(id).job).filter(job => job && orderOpen(job));

// Why a buyer's job cannot be taken now, or null
function jobTrouble({ id, again }) {
    const { met, job, done, missed } = plugOf(id);
    return met === null ? 'You have not met yet' : done !== null && !again ? 'That job is done' : job ? 'You have that job already'
        : max(missed ?? -1, done ?? -1) >= today() ? 'Ask again tomorrow' : null;
}

// Called every frame. Work the player has not been told of before is heard once, however it came:
// an order in the Market, a buyer met for the first time, or one who can be asked again. What is
// there when a game starts or is loaded is not news.
let knownWork = null; // { run, seen }
function updateContracts() {
    if (runId === null) return;
    const fresh = !knownWork || knownWork.run !== runId;
    if (fresh) knownWork = { run: runId, seen: new Set() };
    else if (modal || gamePaused || sceneExit || !PLAY_STATES.includes(gameState)) return; // It keeps until then
    const { seen } = knownWork, known = seen.size;
    for (let order of player.market) if (orderOpen(order)) seen.add('order ' + order.id);
    for (let plug of EVERY_PLUG) {
        const { done, missed } = plugOf(plug.id);
        if (!jobTrouble(plug)) seen.add(`job ${plug.id} ${max(done ?? -1, missed ?? -1)}`);
    }
    if (!fresh && seen.size > known) playCue('contract');
}

function takeJob(plug) {
    const trouble = jobTrouble(plug);
    if (trouble) {
        addNotification(trouble, 'error');
        return false;
    }
    const job = plugOf(plug.id).job = makeJob(plug.id, jobOf(plug), today());
    addNotification(`[order] Job taken: ${job.name}. Until day ${job.due}`, 'success');
    checkpoint();
    return true;
}

// Whoever has an order up when the Market is looked at has been met
function meetBuyers() {
    if (gameState !== 'shop' || storeTab !== 'sell') return;
    const fresh = player.market.filter(order => orderOpen(order) && plugOf(whoOf(order)).met === null).map(whoOf);
    if (!fresh.length) return;
    for (let who of fresh) plugOf(who).met = today();
    addNotification(`[buyer] You met ${fresh.map(who => CAST[who].name).join(' and ')}. See The Plugs`, 'info');
    checkpoint();
}

// Jobs that have run out. Returns whether there were any.
function settleJobs() {
    let any = false;
    for (let { id } of EVERY_PLUG) {
        const state = plugOf(id);
        if (!state.job || orderOpen(state.job)) continue;
        const { id: job, due } = state.job;
        Object.assign(state, { job: null, missed: due, favor: max(0, state.favor - FAVOR.miss) });
        noteOrder({ id: job, who: id, day: due, missed: true });
        addNotification(`[recent] ${CAST[id].name}’s job ran out. You can ask again`, 'warning');
        any = true;
    }
    return any;
}

// What a sale did for the buyer's favor. Part of sellBatch(), which saves it with everything else.
// Returns what to tell the player.
function creditPlug(order, filled, strain) {
    const who = whoOf(order), state = plugOf(who), news = [];
    if (state.met === null) state.met = today();
    if (!filled) return news;
    if (order.who && !order.last) {
        state.job = makeJob(who, PLUGS.find(({ id }) => id === who).job, order.taken, 1);
        news.push(`[order] ${CAST[who].name} liked it. Now ${state.job.size}g at ${bonus(state.job)}/g`);
        return news;
    }
    if (order.who) Object.assign(state, { job: null, done: today() });
    if (who !== GRAY.id) state.favor = min(FAVOR.loyal, state.favor + (order.who ? FAVOR.job : FAVOR.order));
    noteOrder({ id: order.id, who, day: today(), quality: order.got.grams > 0 ? order.got.quality / order.got.grams : 0, strains: Object.keys(order.got.strains) });
    if (who === GRAY.id) news.push(`[done] ${order.name}: delivered, all ${order.size}g of it`);
    else if (state.loyal === null && state.done !== null && state.favor >= FAVOR.loyal) {
        state.loyal = today();
        logJournal({ kind: 'loyal', strain, who });
        news.push(`[achievements] ${CAST[who].name} is loyal now`);
        if (player.plugs.invite === null && PLUGS.every(({ id }) => plugOf(id).loyal !== null)) {
            player.plugs.invite = today();
            news.push('[info] An invitation came. See The Plugs');
        }
    } else news.push(`[order] ${CAST[who].name}: favor ${state.favor} of ${FAVOR.loyal}`);
    return news;
}

// --- Market share ---
// Earl's shop beside Third Wave, by the orders filled in the last SHARE.days days. Each is worth a
// point, and another for SHARE.grade quality or more; so is every different strain in them, and every
// loyal buyer. Half the price is worth SHARE.pull to Third Wave, and so is a point for each job missed.
// It is a score and nothing more: no price or order looks at it.
const SHARE = { days: 30, grade: 85, pull: 10, kept: 24 };

function noteOrder(entry) {
    player.plugs.recent = [entry, ...player.plugs.recent].slice(0, SHARE.kept);
}

function marketShare() {
    const recent = player.plugs.recent.filter(({ day }) => today() - day < SHARE.days);
    const filled = recent.filter(({ missed }) => !missed);
    const parts = {
        filled: filled.length,
        grade: filled.filter(({ quality }) => quality >= SHARE.grade).length,
        strains: new Set(filled.flatMap(({ strains }) => strains)).size,
        loyal: PLUGS.filter(({ id }) => plugOf(id).loyal !== null).length,
        missed: recent.length - filled.length
    };
    const ours = parts.filled + parts.grade + parts.strains + parts.loyal;
    return { ...parts, ours, theirs: SHARE.pull + parts.missed, percent: round(ours / (ours + SHARE.pull + parts.missed) * 100) };
}

// Nobody in Story has a name for the other side until the campaign gives them one
const rivalName = () => player.story.mode === 'story' && !talked('rival') ? 'Half-price boxes' : 'Third Wave';

function showShare() {
    const s = marketShare();
    openModal({
        title: 'Market share', text: `Orders filled in the last ${SHARE.days} days, against somebody selling at half price. It changes no prices.`,
        rows: [['Orders filled', `${s.filled}`], [`Of ${SHARE.grade}% quality or more`, `+${s.grade}`], ['Different strains', `+${s.strains}`], ['Loyal Plugs', `+${s.loyal}`],
            [rivalName(), `${SHARE.pull}${s.missed ? ` + ${s.missed} missed` : ''}`], ['Earl’s share', `${s.ours} of ${s.ours + s.theirs} • ${s.percent}%`]],
        cancel: '[back] Close'
    });
}

// --- Saves ---
// Anything that is not whole goes back to its start. What a job asks for comes from PLUGS, and only
// how far it has come from the save.
function savedGot(got) {
    const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
    if (!object(got) || !object(got.strains) || !(got.grams >= 0) || !(got.quality >= 0) || !(got.grams < 1e6)) return null;
    const { first } = got;
    return {
        grams: got.grams, quality: min(got.quality, got.grams * 100),
        strains: Object.fromEntries(Object.entries(got.strains).filter(([name, grams]) => knownStrain(name) && Number.isFinite(grams) && grams > 0)),
        ...(object(first) && knownStrain(first.strain) && Number.isFinite(first.quality) ? { first: { strain: first.strain, quality: first.quality } } : {})
    };
}

function savedPlugs(from, story, day) {
    const plugs = newPlugs();
    const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
    const when = value => Number.isFinite(value) ? floor(constrain(value, 0, day)) : null;
    if (!object(from) || !object(from.buyers)) { // From before The Plugs. Whoever has said hello has been met.
        const met = { darnell: 'meet-grade', sunny: 'meet-strain', june: 'meet-frost', marty: 'meet-indoor' };
        const seen = object(story) && Array.isArray(story.seen) ? story.seen : [];
        for (let who in met) if (seen.includes(met[who])) plugs.buyers[who].met = day;
        return plugs;
    }
    for (let plug of EVERY_PLUG) { // No Mrs. Gray in saves from before she came
        const was = plug === GRAY ? from.gray : from.buyers[plug.id], state = plug === GRAY ? plugs.gray : plugs.buyers[plug.id];
        if (!object(was)) continue;
        Object.assign(state, { met: when(was.met), done: when(was.done), missed: when(was.missed), loyal: when(was.loyal),
            favor: Number.isFinite(was.favor) ? floor(constrain(was.favor, 0, FAVOR.loyal)) : 0 });
        if (state.done === null || plug === GRAY) state.loyal = null;
        const given = jobOf(plug, state);
        if (object(was.job) && was.job.id === given.id && (state.done === null || plug.again) && when(was.job.taken) !== null) {
            const job = makeJob(plug.id, given, when(was.job.taken), was.job.part === 1 && given.then ? 1 : 0);
            const got = savedGot(was.job.got);
            if (got && Number.isFinite(was.job.left)) Object.assign(job, { left: constrain(was.job.left, 0, job.size), got });
            if (!orderDone(job)) state.job = job;
        }
        if (state.met === null && (state.job || state.done !== null || state.favor > 0)) state.met = day;
    }
    plugs.recent = (Array.isArray(from.recent) ? from.recent : []).filter(e => object(e) && EVERY_PLUG.some(({ id }) => id === e.who) && when(e.day) !== null &&
        (e.missed === true || (Number.isFinite(e.quality) && Array.isArray(e.strains)))).slice(0, SHARE.kept).map(({ id, who, day, missed, quality, strains }) =>
        ({ id: typeof id === 'string' ? id.slice(0, 40) : Number.isSafeInteger(id) ? id : 0, who, day: when(day), ...(missed === true ? { missed: true } : { quality: constrain(quality, 0, 100), strains: [...new Set(strains.filter(knownStrain))] }) }));
    if (PLUGS.every(({ id }) => plugs.buyers[id].loyal !== null)) plugs.invite = when(from.invite) ?? day;
    return plugs;
}

// --- Screen ---
// Part of the Store, reached from the Market
function toOrder(id) {
    playButtonSFX();
    storeTab = 'sell';
    marketBuyer = id;
    pageAnchors['store-sell'] = 0;
}

function askJob(plug) {
    const trouble = jobTrouble(plug);
    if (trouble) return addNotification(trouble, 'error');
    const job = makeJob(plug.id, jobOf(plug), today()), { then, days } = jobOf(plug);
    openModal({
        paper: true, title: job.name, text: `${CAST[plug.id].name} wants ${job.size}g${then ? ' to start with' : ''}, in as many deliveries as you like.`,
        rows: [['Wants', kindOf(job).wants(job)], ['Pays', `${money(abs(job.premium))}/g ${job.premium < 0 ? 'under' : 'over'} base price`],
            ...(then ? [['Then', `${then.size}g at ${bonus(then)}/g`]] : []), ['Time', `${days} days, to day ${job.due}`], plug === GRAY ? ['If it runs out', 'Ask again the next day'] : ['Favor', `+${FAVOR.job} done, −${FAVOR.miss} if it runs out`]],
        cancel: '[back] Not now', confirm: '[check] Take the job', run: () => takeJob(plug), focusAfter: 'plug-' + plug.id
    });
}

// What she is waiting for, if anything
const grayWaits = () => player.story.mode !== 'story' ? 'She only comes by in Story' : talked('rival-won') ? 'She comes by soon' : !talked('rival') ? 'First: who sells half price?' : 'First: win the town back';
function readInvitation() {
    openModal({
        paper: true, title: 'An invitation', text: '“I hear six difficult people agree about you. That has never happened before. I buy quietly, and I don’t haggle. Keep an evening free. Wipe your feet.” There is no name on it.',
        rows: [['Came', `Day ${player.plugs.invite}`], ['From', 'Unsigned'], ['The evening', grayWaits()]], cancel: '[back] Put it away'
    });
}

// What a buyer's card says: { line, button: [label, action, look] or null, trouble }
function plugNow(plug) {
    const state = plugOf(plug.id), { job } = state;
    if (plug === GRAY && !job) {
        const off = !!jobTrouble(plug), { name, size, quality } = jobOf(plug);
        return { line: state.missed !== null && state.missed > (state.done ?? -1) ? `${name} ran out on day ${state.missed}. The offer stands.` : state.done !== null ? `“I’ll take more, whenever you have it. ${size}g, ${quality}% or better. You know how I like it.”` : `“${plug.hi}”`,
            button: [off ? '[recent] Ask again tomorrow' : '[order] See the job', () => askJob(plug), 'primary'], off };
    }
    if (state.met === null) return { line: 'You haven’t met. They turn up in the Market when they have an order.' };
    const order = player.market.find(o => orderOpen(o) && !orderDone(o) && whoOf(o) === plug.id);
    const toMarket = order && [`[sell] Order: ${floor(order.left)}g`, () => toOrder(order.id), 'secondary'];
    if (job && orderOpen(job)) return { line: `${job.name}: ${kindOf(job).wants(job)}. ${progressOf(job)}, ${daysLeft(job)}.`, button: ['[sell] Deliver', () => toOrder(job.id), 'primary'], live: true };
    if (state.loyal !== null) return { line: `“${plug.loyal}”`, button: toMarket };
    if (state.done !== null) return { line: `${plug.job.name} is done. Fill ${favorNeeded(state)} more of ${CAST[plug.id].name}’s market orders.`, button: toMarket };
    const trouble = jobTrouble(plug);
    return { line: state.missed !== null ? `${plug.job.name} ran out on day ${state.missed}. The offer stands.` : `“${plug.hi}”`,
        button: [trouble ? '[recent] Ask again tomorrow' : '[order] See the job', () => askJob(plug), 'primary'], off: !!trouble };
}

function drawPlugs(area) {
    const m = metrics();
    drawShare({ ...area, h: m.btn });
    area = { ...area, y: area.y + m.btn + m.gap, h: area.h - m.btn - m.gap };
    const count = PLUGS.length + 1;
    const grid = gridLayout(area, count, min(198 * m.k, area.w), 128 * m.k, 420 * m.k, 210 * m.k);
    const { page, items } = pageOf('plugs', count, grid);
    for (let { index, cell } of items) PLUGS[index] ? drawPlug(PLUGS[index], cell) : plugOf(GRAY.id).met !== null ? drawPlug(GRAY, cell) : drawInvitation(cell);
    drawFooter(grid, page, 'plugs', { label: '[back] Back', action: () => {
        playButtonSFX('close');
        storeTab = 'sell';
    } });
}

// The two sides as one bar. Pressing it shows how it is counted.
function drawShare(r) {
    const m = metrics(), { percent } = marketShare();
    const w = min(r.w, 620 * m.k), x = r.x + (r.w - w) / 2;
    drawCard({ x, y: r.y, w, h: r.h });
    const icon = r.h - 10, left = x + 7 + icon + 7, room = x + w - 9 - left;
    if (storyIcons.gauge) drawArtImage(storyIcons.gauge, { x: x + 7, y: r.y + 5, w: icon, h: icon });
    else drawMenuIcon('sell', x + 7 + icon / 2, r.y + r.h / 2, icon * 0.7, UI.brass);
    textFont(UI_FONT);
    textStyle(BOLD);
    textAlign(LEFT, CENTER);
    fill(...UI.sage);
    fitText(`Earl’s shop ${percent}%`, left, r.y + r.h * 0.32, room * 0.48, 14 * m.k);
    textAlign(RIGHT, CENTER);
    fill(...UI.soft);
    fitText(`${rivalName()} ${100 - percent}%`, left + room, r.y + r.h * 0.32, room * 0.5, 14 * m.k);
    const y = r.y + r.h * 0.62, h = r.h * 0.2;
    noStroke();
    fill(...UI.bg);
    rect(left, y, room, h, h / 2);
    fill(...UI.sage);
    if (percent > 0) rect(left, y, max(h, room * percent / 100), h, h / 2);
    fill(...UI.ink);
    rect(left + room / 2 - 1, y - 2, 2, h + 4); // Halfway
    const btn = new Button(x, r.y, w, r.h, '', showShare, 'quiet', 'share');
    btn.ghost = true;
    buttons.push(btn);
}

function drawPlug(plug, r) {
    const m = metrics(), state = plugOf(plug.id);
    const met = state.met !== null, loyal = state.loyal !== null || (plug === GRAY && state.done !== null);
    const { line, button, off, live } = plugNow(plug);
    const inset = 8 * m.k;
    drawCard(r, loyal ? 'done' : live ? 'live' : met ? 'plain' : 'locked');
    const btnY = r.y + r.h - m.btn - 6;
    const headH = min(46 * m.k, (btnY - r.y) * 0.5), face = headH;
    drawingContext.save();
    if (!met) drawingContext.globalAlpha *= 0.45;
    drawPerson(plug.id, { x: r.x + inset, y: r.y + 5, w: face, h: face }, true);
    drawingContext.restore();
    const x = r.x + inset + face + 7 * m.k, w = r.x + r.w - inset - x, rowH = headH / 2;
    textFont(UI_FONT);
    textAlign(LEFT, CENTER);
    textStyle(BOLD);
    fill(...UI.ink);
    fitText(CAST[plug.id].card || CAST[plug.id].name, x, r.y + 5 + rowH * 0.5, w, min(15 * m.k, rowH * 0.85));
    textStyle(NORMAL);
    if (plug === GRAY) {
        fill(...(loyal ? UI.sage : UI.soft));
        fitText(loyal ? 'Buys for good. No favors' : 'The last order. No favors', x, r.y + 5 + rowH * 1.5, w, min(12.5 * m.k, rowH * 0.75));
    } else drawFavor(plug, state, { x, y: r.y + 5 + rowH * 1.5, w, h: rowH });
    fill(...UI.ink);
    const textY = r.y + 5 + headH + 3, foot = button ? btnY : r.y + r.h - 6;
    fitParagraph(line, { x: r.x + inset, y: textY, w: r.w - inset * 2, h: foot - textY - 3 }, 13.5 * m.k, 9, LEFT, TOP);
    if (!button) return;
    const btn = new Button(r.x + inset, btnY, r.w - inset * 2, m.btn, button[0], button[1], button[2], 'plug-' + plug.id);
    btn.enabled = !off;
    buttons.push(btn);
}

// Favor as marks and as words, centred on y
function drawFavor(plug, state, { x, y, w, h }) {
    const m = metrics(), met = state.met !== null, loyal = state.loyal !== null;
    const dot = min(9 * m.k, h * 0.5);
    for (let i = 0; i < FAVOR.loyal; i++) {
        stroke(...(loyal ? UI.sage : UI.brass));
        strokeWeight(1.5);
        if (i < state.favor || loyal) fill(...(loyal ? UI.sage : UI.brass));
        else noFill();
        ellipse(x + dot / 2 + 1 + i * (dot + 4), y, dot, dot);
    }
    noStroke();
    textStyle(NORMAL);
    fill(...(loyal ? UI.sage : UI.soft));
    const wordsX = x + FAVOR.loyal * (dot + 4) + 4;
    const favor = `Favor ${state.favor}/${FAVOR.loyal}`, wordSize = min(12.5 * m.k, h * 0.75);
    textSize(wordSize);
    const both = textWidth(`${favor} • ${plug.likes}`) * 0.85 < x + w - wordsX; // Else only the favor: the job says the rest
    fitText(loyal ? `Loyal since day ${state.loyal}` : !met ? 'Not met' : both ? `${favor} • ${plug.likes}` : favor, wordsX, y, x + w - wordsX, wordSize);
}

function drawInvitation(r) {
    const m = metrics(), { invite } = player.plugs, here = invite !== null;
    const loyal = PLUGS.filter(({ id }) => plugOf(id).loyal !== null).length;
    drawCard(r, here ? 'live' : 'locked');
    const btnY = r.y + r.h - m.btn - 6, size = min(46 * m.k, (btnY - r.y) * 0.5), inset = 8 * m.k;
    const box = { x: r.x + inset, y: r.y + 5, w: size, h: size };
    if (here && storyIcons.folder) drawArtImage(storyIcons.folder, box);
    else drawMenuIcon(here ? 'info' : 'lock', box.x + size / 2, box.y + size / 2, size * 0.6, here ? UI.brass : UI.soft);
    const x = box.x + size + 7 * m.k, w = r.x + r.w - inset - x;
    textFont(UI_FONT);
    textAlign(LEFT, CENTER);
    textStyle(BOLD);
    fill(...(here ? UI.ink : UI.soft));
    fitText(here ? 'An invitation' : '???', x, r.y + 5 + size * 0.25, w, min(15 * m.k, size * 0.42));
    textStyle(NORMAL);
    fill(...UI.soft);
    fitText(here ? `Day ${invite} • Unsigned` : `${loyal} of ${PLUGS.length} loyal`, x, r.y + 5 + size * 0.75, w, min(12.5 * m.k, size * 0.38));
    const textY = r.y + 8 + size;
    fitParagraph(here ? 'It was under the cat. Nobody saw who brought it.' : 'Somebody is waiting to see whether all six come round.', { x: r.x + inset, y: textY, w: r.w - inset * 2, h: (here ? btnY : r.y + r.h - 6) - textY - 3 }, 13.5 * m.k, 9, LEFT, TOP);
    if (here) buttons.push(new Button(r.x + inset, btnY, r.w - inset * 2, m.btn, '[info] Read it', readInvitation, 'primary', 'invite'));
}

// === PAUSE MENU ===
// Centred modal panel; returns its padded content area.
function drawPanel(maxW, maxH, material = 'spruce') {
    const m = metrics();
    const w = min(maxW, width - m.pad * 2);
    const h = min(maxH, height - m.pad * 2);
    const r = { x: (width - w) / 2, y: (height - h) / 2, w, h };
    drawBoard(r, material);
    const inset = m.pad * 1.25;
    return { x: r.x + inset, y: r.y + inset, w: r.w - inset * 2, h: r.h - inset * 2 };
}

function drawPauseMenu() {
    // Draw the game screen in background (frozen)
    drawGrowingScreen();

    push();
    // Dark overlay
    fill(...UI.bg, 205);
    noStroke();
    rect(0, 0, width, height);

    const m = metrics();
    const entries = [
        ['escape', '[play] Resume', 'primary', () => {
            playButtonSFX('close');
            // Use savedGameplayState to return to actual gameplay
            gameState = savedGameplayState || previousGameState || 'growing';
            gamePaused = false;
        }],
        ['save', '[save] Save game', 'secondary', requestSave],
        ['photo', '[photo] Photo View', 'secondary', openPhotoView],
        ['strains', '[journal] Field Journal', 'secondary', () => {
            playButtonSFX();
            previousGameState = 'paused';
            gameState = 'strainList';
        }],
        ['story', '[select] Story', 'secondary', () => {
            playButtonSFX();
            storyTab = player.story.mode === 'story' ? 'chapters' : 'progress';
            pageAnchors.chapters = max(0, CHAPTERS.findIndex(chapter => !chapterOver(chapter)));
            gameState = 'story';
        }],
        ['achievements', '[achievements] Achievements', 'secondary', () => openAchievements('paused')],
        ['hybridize', '[breed] Genetics Lab', 'secondary', () => {
            playButtonSFX('lab');
            previousGameState = 'paused';
            gameState = 'hybridization';
            gamePaused = false; // Allow game to continue while in hybridization
        }],
        ['move', growLocation === 'indoor' ? '[outdoor] Move outdoors' : '[indoor] Move indoors', 'secondary', requestMove, plants.length > 0],
        ['settings', '[settings] Settings', 'secondary', () => {
            playButtonSFX();
            previousGameState = 'paused';
            gameState = 'settings';
        }],
        ...(app.update ? [['update', '[update] Update game', 'secondary', () => requestUpdate()]] : []),
        ['menu', '[menu] Main menu', 'quiet', requestQuit]
    ];

    const cols = m.short ? 3 : height < entries.length * (m.btn + m.gap) + 90 * m.k ? 2 : 1;
    const spare = (cols - entries.length % cols) % cols; // Resume takes what would be left over
    const rows = ceil(entries.length / cols);
    const inner = drawPanel((cols > 1 ? 640 : 400) * m.k, (cols === 3 ? 300 : cols === 2 ? 110 + rows * 54 : 470 + (entries.length - 7) * 54) * m.k);
    const area = drawHeader('Paused', `Day ${floor(gameTime / DAY_TICKS)} • $${player.money.toLocaleString('en-US')} • ${progressSaved ? 'Saved' : 'Not saved'}`, inner);
    const w = (area.w - m.gap * (cols - 1)) / cols;
    const h = (area.h - m.gap * (rows - 1)) / rows;
    buttons = entries.map(([id, label, look, action, dimmed], i) => {
        const cell = i > 0 ? i + spare : 0;
        const btn = new Button(area.x + (cell % cols) * (w + m.gap), area.y + floor(cell / cols) * (h + m.gap),
            i === 0 ? w + spare * (w + m.gap) : w, h, label, action, look, id);
        btn.dimmed = btn.locked = !!dimmed;
        return btn;
    });
    pop();
}

// === SETTINGS MENU ===
function drawSettingsMenu() {
    push();
    drawMenuBackdrop();
    buttons = [];

    const m = metrics();
    const inner = drawPanel(560 * m.k, 580 * m.k);
    const area = drawHeader('Settings', null, inner);
    const free = area.h - m.btn - m.gap;
    const shareRow = free / 6 < m.btn; // Short windows: all the switches on one row
    const shareBack = free / 4 < m.btn; // The shortest: Save data and Back join them
    const rowsH = shareBack ? area.h : free;
    const cells = shareBack ? 5 : 3;
    const cell = (area.w - m.gap * (cells - 1)) / cells;
    const rowH = rowsH / (shareRow ? 4 : 6);
    const btnH = min(m.btn, rowH - 4);
    const labelW = area.w * 0.4;
    const ctrlX = area.x + labelW;
    const ctrlW = area.w - labelW;

    textFont(UI_FONT);
    textStyle(BOLD);
    noStroke();

    const label = (row, str) => {
        fill(...UI.ink);
        textAlign(LEFT, CENTER);
        fitText(str, area.x, area.y + rowH * (row + 0.5), labelW - 8, 17 * m.k);
    };
    const volume = (row, name, key, changed) => {
        const y = area.y + rowH * (row + 0.5);
        const barX = ctrlX + m.btn + m.gap;
        const barW = ctrlW - (m.btn + m.gap) * 2;
        label(row, `${name} ${round(audioSettings[key] * 100)}%`);
        fill(...UI.bg);
        rect(barX, y - 6, barW, 12, 6);
        fill(...UI.sage);
        if (audioSettings[key] > 0) rect(barX, y - 6, max(12, barW * audioSettings[key]), 12, 6);
        const step = delta => () => {
            playButtonSFX();
            audioSettings[key] = constrain(round((audioSettings[key] + delta) * 10) / 10, 0, 1);
            storeAudioSettings();
            changed();
        };
        const stepper = (x, sign, delta, id, usable) => {
            const btn = new Button(x, y - btnH / 2, m.btn, btnH, sign, step(delta), 'secondary', key + id);
            btn.enabled = usable;
            buttons.push(btn);
        };
        stepper(ctrlX, '−', -0.1, '-down', audioSettings[key] > 0);
        stepper(ctrlX + ctrlW - m.btn, '+', 0.1, '-up', audioSettings[key] < 1);
    };
    const toggle = (row, icon, name, key, changed, usable = true) => {
        const on = usable && audioSettings[key];
        const y = area.y + rowH * ((shareRow ? 3 : row) + 0.5);
        const w = shareRow ? cell : min(120 * m.k, ctrlW);
        const x = shareRow ? area.x + (row - 3) * (w + m.gap) : area.x + area.w - w;
        const state = on ? 'On' : 'Off';
        if (!shareRow) label(row, `[${icon}] ${name}`);
        const btn = new Button(x, y - btnH / 2, w, btnH, (shareRow ? `[${icon}] ` : '')
            + (!usable ? shareRow ? `No ${name.toLowerCase()}` : 'Unavailable' : shareRow ? `${name}: ${state}` : state), () => {
            playButtonSFX();
            audioSettings[key] = !audioSettings[key];
            storeAudioSettings();
            changed();
        }, 'quiet', key);
        btn.selected = on;
        btn.enabled = usable;
        buttons.push(btn);
    };

    volume(0, '[music] Music volume', 'musicVolume', () => {});
    volume(1, '[sound] Sound volume', 'sfxVolume', () => {});
    volume(2, '[ambience] Ambience', 'ambienceVolume', () => { ambiencePreview = millis() + 2500; });
    toggle(3, 'music', 'Music', 'musicEnabled', () => {});
    toggle(4, 'sound', shareRow ? 'Sounds' : 'Sound effects', 'sfxEnabled', () => {});
    toggle(5, 'vibration', 'Vibration', 'hapticsEnabled', () => buzz('success'), hapticsSupported());

    const half = (area.w - m.gap) / 2;
    const footer = i => shareBack ? { x: area.x + (3 + i) * (cell + m.gap), y: area.y + rowH * 3.5 - btnH / 2, w: cell, h: btnH }
        : { x: area.x + i * (half + m.gap), y: area.y + area.h - m.btn, w: half, h: m.btn };
    const files = footer(0), back = footer(1);
    buttons.push(new Button(files.x, files.y, files.w, files.h, '[save] Save data', () => openSaveData('settings'), 'secondary', 'saveData'));
    buttons.push(new Button(back.x, back.y, back.w, back.h, '[back] Back', () => {
        playButtonSFX('close');
        gameState = previousGameState || 'titleScreen';
    }, 'quiet', 'escape'));
    if (shareRow) matchButtons(buttons.slice(6, shareBack ? 11 : 9)); // The switches, after the volume steps
    pop();
}

// === FIELD JOURNAL ===
// Five views of one run: what to do next, the strain collection, the strain being worked towards, a lesson in growing
// a batch for the indoor buyer, and what has
// happened. player.journal is { pin, indoor, log }: a strain name or null, the day the indoor goal was
// reached or null, and the latest events, newest first. Only what was really recorded is in the log; nothing is made up for older saves.
const JOURNAL_LIMIT = 30;
let journalView = 'next'; // 'next' (not from the title: see drawStrainListMenu()), 'collection', 'tracked', 'indoor' or 'activity'
let strainTab = 'all'; // 'all', 'unlocked', 'locked' or 'frost'

// event: { kind: 'cross', strain, parents, isNew }, { kind: 'frost', strain }, { kind: 'indoor', strain, quality },
// { kind: 'animal', strain, who: 'deer' if it was one }, { kind: 'theft', strain }, { kind: 'raid', strain, fine },
// { kind: 'landing' or 'meteor', strain: the one it brings },
// { kind: 'loyal', strain: of the sale that did it, who }, or { kind: 'order', strain, buyer: the kind of order, size, who }. Call before recordAchievement(), which saves the run.
function logJournal(event) {
    player.journal.log = [{ ...event, day: today() }, ...player.journal.log].slice(0, JOURNAL_LIMIT);
}

const knownStrain = name => typeof name === 'string' && Object.hasOwn(strainDatabase, name);
function goodEvent(e) {
    const known = knownStrain;
    return e !== null && typeof e === 'object' && known(e.strain) && Number.isSafeInteger(e.day) && e.day >= 0 && (
        ['frost', 'animal', 'theft'].includes(e.kind) ||
        (['landing', 'meteor'].includes(e.kind) && e.strain === METEOR.strain) ||
        (e.kind === 'raid' && Number.isInteger(e.fine) && e.fine >= 0 && e.fine <= RAID_FINE.most) ||
        (e.kind === 'indoor' && Number.isInteger(e.quality) && e.quality >= 0 && e.quality <= 100) ||
        (e.kind === 'cross' && Array.isArray(e.parents) && e.parents.length === 2 && e.parents.every(known)) ||
        (e.kind === 'loyal' && PLUGS.some(({ id }) => id === e.who)) ||
        (e.kind === 'order' && ORDER_KINDS.some(({ kind }) => kind === e.buyer) && Number.isInteger(e.size) && e.size > 0 && e.size <= 300));
}

function savedJournal(from) {
    const { pin, indoor, log } = from !== null && typeof from === 'object' ? from : {};
    return {
        pin: knownStrain(pin) && strainDatabase[pin].parents ? pin : null,
        indoor: Number.isSafeInteger(indoor) && indoor >= 0 ? indoor : null,
        log: (Array.isArray(log) ? log : []).filter(goodEvent).slice(0, JOURNAL_LIMIT).map(({ kind, strain, day, parents, isNew, buyer, size, quality, fine, who }) =>
            ({ kind, strain, day, ...(kind === 'cross' ? { parents: [...parents], isNew: isNew === true } : kind === 'order' ? { buyer, size, ...([...PLUGS, GRAY].some(({ id }) => id === who) ? { who } : {}) } : kind === 'loyal' ? { who } : kind === 'indoor' ? { quality } : kind === 'raid' ? { fine } : kind === 'animal' && who === 'deer' ? { who } : {}) }))
    };
}

// --- The way to a goal ---
// All of it is worked out from the recipes and from what is owned and growing now, so it cannot go
// stale. Nothing here changes the game.

// Plants and seeds of a strain that could be a parent. frost: only FROST+ ones count.
function parentStock(strain, frost) {
    const fits = item => item.strain === strain;
    const growing = plants.filter(plant => fits(plant) && (!frost || plant.isFrostPlus()));
    const ready = growing.filter(breedable).length;
    return { ready, growing: growing.length - ready, seeds: player.inventory.seeds.filter(seed => fits(seed) && (!frost || seed.frostPlus)).length };
}

// What a recipe wants of each parent strain: [{ strain, frost, need, ready, growing, seeds }]
function parentGroups(name) {
    const { parents, needs } = strainDatabase[name];
    return [...new Set(parents)].map(strain => {
        const frost = needs.frostPlus === strain;
        return { strain, frost, need: parents.filter(p => p === strain).length, ...parentStock(strain, frost) };
    });
}

// The best plants for a cross that are ready now, up to two: FROST+ where it counts, then healthiest
function bestParents(name) {
    const { parents, needs } = strainDatabase[name];
    const chosen = [];
    for (let strain of parents) {
        const rank = plant => (needs.frostPlus === strain && plant.isFrostPlus() ? 1000 : 0) + plant.health;
        const [best] = plants.filter(p => p.strain === strain && breedable(p) && !chosen.includes(p)).sort((a, b) => rank(b) - rank(a));
        if (best) chosen.push(best);
    }
    return chosen;
}

// Every step from the starters to a strain, parents first: [{ kind: 'breed' or 'frost', strain,
// place, done }]. A strain in the collection needs nothing before it. A recipe that wants a FROST+
// parent has a step for growing one, open for as long as there is none to use.
function goalSteps(goal, owner = player) {
    const steps = [];
    const found = name => owner.unlockedStrains.includes(name);
    const visit = (name, wanted) => {
        const { parents, needs } = strainDatabase[name];
        if (!parents || steps.some(step => step.kind === 'breed' && step.strain === name)) return;
        const open = wanted && !found(name);
        for (let parent of parents) {
            visit(parent, open);
            if (needs.frostPlus !== parent) continue;
            const have = owner.inventory.seeds.some(seed => seed.strain === parent && seed.frostPlus) ||
                (owner === player && plants.some(p => p.strain === parent && p.isFrostPlus() && (!needs.place || p.location === needs.place)));
            steps.push({ kind: 'frost', strain: parent, place: needs.place, done: !open || (found(parent) && have) });
        }
        steps.push({ kind: 'breed', strain: name, done: !open });
    };
    visit(goal, true);
    // A strain met first on a finished branch may still be wanted by another
    const wanted = new Set();
    const mark = name => {
        if (found(name) || wanted.has(name) || !strainDatabase[name].parents) return;
        wanted.add(name);
        strainDatabase[name].parents.forEach(mark);
    };
    mark(goal);
    for (let step of steps) if (step.kind === 'breed') step.done = !wanted.has(step.strain);
    return steps;
}

const stepName = step => (step.kind === 'frost' ? 'FROST+ ' : '') + step.strain;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// What to do now for a step: { text, to, strain, pair }. to: 'lab' or 'store' when that is the place
// to go. pair: the plants to put in the lab.
function nextMove(step) {
    const buy = (strain, count) => ({
        to: 'store', strain, text: `Buy ${plural(count, `${strain} seed`)} at the Seed Store, ${money(seedPrice(strain))}${count > 1 ? ' each' : ''}.`
    });
    const move = place => ({
        text: plants.length ? `Harvest every tray, then move ${place}s from the pause menu. Seeds come along, plants cannot.`
            : `Move ${place}s from the pause menu, then plant there.`
    });
    const plant = (name, count) => ({
        text: plants.length >= trayCount() ? `Every tray is full. Harvest one, then plant ${name}.` : `Plant ${plural(count, `${name} seed`)}.`
    });
    const { strain } = step;

    if (step.kind === 'frost') {
        const outside = plants.filter(p => p.strain === strain && p.location === 'outdoor');
        const earned = outside.filter(p => p.isFrostPlus());
        if (earned.some(breedable)) return { text: `Harvest the FROST+ ${strain}. Its seeds carry FROST+${step.place ? ` ${step.place}s` : ' on'}.` };
        if (earned.length) return { text: `${strain} is FROST+. Harvest it once it is ready, with frost damage still under ${FROST.maxDamage}%.` };
        if (outside.length) return { text: `Keep ${strain} outdoors through a frost, then harvest it for FROST+ seeds.` };
        if (!parentStock(strain, false).seeds) return buy(strain, 1);
        return growLocation === 'outdoor' ? plant(strain, 1) : move('outdoor');
    }

    const pair = bestParents(strain);
    const trouble = crossTrouble(pair, strain);
    if (!trouble) return { to: 'lab', pair, text: `Your plants can breed ${strain} now. Cross them in the Genetics Lab.` };
    const { needs } = strainDatabase[strain];
    const place = needs.frost ? 'outdoor' : needs.place;
    const elsewhere = !!place && place !== growLocation;
    const groups = parentGroups(strain);
    const label = g => (g.frost ? 'FROST+ ' : '') + g.strain;
    for (let g of groups) {
        const short = g.need - g.seeds - (elsewhere ? 0 : g.ready + g.growing);
        if (short <= 0) continue;
        if (g.frost) return { text: `Get a ${label(g)} seed: harvest one that went through a frost outdoors.` };
        const order = buy(g.strain, short);
        if (elsewhere && g.ready + g.growing) order.text += ` This cross is made ${place}s, and plants cannot move there.`;
        return order;
    }
    if (elsewhere) return move(place);
    for (let g of groups) {
        const short = g.need - g.ready - g.growing;
        if (short > 0) return plant(label(g), short);
    }
    const waiting = groups.find(g => g.ready < g.need);
    if (waiting) return { text: `Let ${label(waiting)} grow until it is ready, and leave it in its tray for the cross.` };
    return { to: 'lab', pair, text: `${trouble}.${needs.health && pair.some(p => p.health < needs.health) ? ' Water, feed and spray to raise it.' : ''}` };
}

// The things a step asks for: [{ text, value, lack }], the parents first, with their strain
function stepNeeds(step) {
    const stock = (strain, frost, need, { ready, growing, seeds }) => ({
        strain, text: (frost ? 'FROST+ ' : '') + strain + (need > 1 ? ` ×${need}` : ''), value: `${ready} ready, ${growing} growing, ${plural(seeds, 'seed')}`, lack: ready < need, parent: true
    });
    if (step.kind === 'frost') {
        const outside = plants.filter(p => p.strain === step.strain && p.location === 'outdoor').sort((a, b) => b.frostExposure - a.frostExposure)[0];
        const inFrost = RECIPE_NEEDS.frost.lack();
        return [
            stock(step.strain, false, 1, parentStock(step.strain, false)),
            { text: RECIPE_NEEDS.frost.text(), value: inFrost || 'now', lack: !!inFrost },
            { text: 'Frost exposure', value: `${floor(outside ? outside.frostExposure : 0)} of ${FROST.minExposure}`, lack: !outside || outside.frostExposure < FROST.minExposure },
            { text: `Frost damage under ${FROST.maxDamage}%`, value: outside ? `${floor(outside.frostDamage)}%` : 'no plant yet', lack: !outside || outside.frostDamage >= FROST.maxDamage }
        ];
    }
    const pair = bestParents(step.strain);
    const checks = recipeChecks(step.strain, pair).slice(strainDatabase[step.strain].parents.length); // The parents have rows of their own
    return [
        ...parentGroups(step.strain).map(g => stock(g.strain, g.frost, g.need, g)),
        ...checks.map(({ text, lack }) => ({ text, value: !lack ? 'yes' : /^(not chosen|choose)/.test(lack) ? 'parents not ready' : lack, lack: !!lack })),
        (trouble => ({ text: 'Can breed now', value: trouble ? 'no' : 'yes', lack: !!trouble }))(crossTrouble(pair, step.strain))
    ];
}

function setPin(name) {
    player.journal.pin = name;
    checkpoint();
}

function requestPin(name) {
    const { pin } = player.journal;
    if (pin === name) {
        playButtonSFX();
        journalView = 'tracked';
        return;
    }
    const left = goalSteps(name).filter(step => !step.done).length;
    openModal({
        title: 'Track this strain?', strain: name, text: `${name}: ${recipeHint(name)}.`,
        rows: [['Steps to go', `${left}`], ...(pin ? [['Replaces', pin]] : [])],
        confirm: '[goal] Pin goal', focusAfter: 'tab-tracked', run: () => {
            setPin(name);
            journalView = 'tracked';
        }
    });
}

// Go to where the next move is made. Worked out again here: plants may have changed since it was drawn.
function followGoal() {
    const step = goalSteps(player.journal.pin).find(s => !s.done);
    const move = step && nextMove(step);
    if (!move || !move.to) return;
    playButtonSFX();
    previousGameState = 'paused';
    gamePaused = false;
    if (move.to === 'lab') {
        playButtonSFX('lab');
        clearLab();
        labParents = [move.pair[0] || null, move.pair[1] || null];
        labTarget = step.strain;
        gameState = 'hybridization';
        return;
    }
    openStore();
    storeTab = 'seeds';
    pageAnchors['store-seeds'] = Object.keys(strainDatabase).filter(name => player.unlockedStrains.includes(name)).indexOf(move.strain);
}

// --- Screen ---
function drawStrainListMenu() {
    push();
    drawMenuBackdrop();
    buttons = [];
    textFont(UI_FONT);

    const m = metrics();
    const fromTitle = previousGameState === 'titleScreen'; // Then it shows the saved game, and only to read
    const owner = (fromTitle && titleSavedPlayer) || player;
    const view = fromTitle && journalView === 'next' ? 'collection' : journalView;
    const secrets = secretsFound(owner).length;
    const area = drawHeader('Field Journal', view === 'next' ? `Day ${today()} • [cash] ${money(player.money)}` : !fromTitle && meteorWaits() ? '[goal] Objective: see what came down beyond the fence' : `Discovered: ${rosterFound(owner).length} / ${ROSTER.length}${secrets ? ` + ${secrets} secret` : ''}`);
    const used = drawTabs(area.y, [
        ...(fromTitle ? [] : [{ id: 'next', label: '[next] Next Move' }]),
        { id: 'collection', label: '[journal] Collection' }, { id: 'tracked', label: fromTitle ? '[goal] Tracked Strain' : '[goal] Tracked' },
        { id: 'indoor', label: fromTitle ? '[quality] Indoor Goal' : '[quality] Indoor' }, { id: 'activity', label: fromTitle ? '[recent] Recent Activity' : '[recent] Activity' }
    ], view, id => { journalView = id; });
    area.y += used;
    area.h -= used + m.btn + m.gap;
    ({ next: drawNextMove, collection: drawCollection, tracked: drawTracked, indoor: drawIndoorGoal, activity: drawActivity })[view](area, owner, fromTitle);
    pop();
}

function drawJournalFooter(grid, page, key, main) {
    // A landing that was not seen to can be seen to from any page with no business of its own
    if (!main && previousGameState !== 'titleScreen' && meteorWaits()) main = { id: 'meteor', label: '[meteor] Investigate', action: investigateMeteor };
    drawFooter(grid, page, key, { label: '[back] Back', action: () => {
        playButtonSFX('close');
        gameState = previousGameState === 'titleScreen' ? 'titleScreen' : 'paused';
    } }, main);
}

function drawCollection(area, owner, readOnly) {
    const m = metrics();
    const all = strainsKnown(owner);
    const unlocked = all.filter(name => owner.unlockedStrains.includes(name));
    const locked = all.filter(name => !owner.unlockedStrains.includes(name));
    const frosty = all.filter(name => frostPlusStrains(owner).includes(name));
    const shown = { all, unlocked, locked, frost: frosty }[strainTab];
    const used = drawTabs(area.y, [
        { id: 'all', label: '[details] All', note: `${all.length} strains` },
        { id: 'unlocked', label: '[done] Discovered', note: `${unlocked.length}` },
        { id: 'locked', label: '[lock] Undiscovered', note: `${locked.length}` },
        { id: 'frost', label: '[frost] FROST+', note: `${frosty.length} documented` }
    ], strainTab, id => { strainTab = id; });
    area = { ...area, y: area.y + used, h: area.h - used };

    const cardW = (m.short || m.portrait ? 150 : 175) * m.k;
    const key = strainTab === 'all' ? 'strains' : 'strains-' + strainTab;
    const grid = gridLayout(area, shown.length, cardW, 98 * m.k, 260 * m.k, 220 * m.k);
    const { page, items } = pageOf(key, shown.length, grid);
    if (!shown.length) {
        fill(...UI.ink);
        fitParagraph(strainTab === 'frost' ? 'No FROST+ harvest yet. Outdoors, let a plant go through a frost and harvest it with little damage.'
            : 'Every strain is discovered!', area, 18 * m.k);
    }
    for (let { index, cell } of items) {
        const name = shown[index];
        const isLocked = locked.includes(name);
        drawStrainCard(cell, {
            screen: 'strains', name, locked: isLocked, frostPlus: frosty.includes(name), title: name, art: true,
            pinned: owner.journal.pin === name, pick: readOnly ? null : () => requestPin(name)
        });
    }
    drawJournalFooter(grid, page, key);
}

function drawTracked(area, owner, readOnly) {
    const m = metrics();
    const goal = owner.journal.pin;
    if (!goal) {
        fill(...UI.ink);
        fitParagraph(readOnly ? 'No strain is tracked in the saved game.' : 'No strain is tracked yet. Choose an undiscovered strain to see every step towards it.', area, 18 * m.k);
        drawJournalFooter(null, 0, 'tracked', readOnly ? null : { id: 'choose', label: '[goal] Choose a strain', action: () => {
            playButtonSFX();
            journalView = 'collection';
            strainTab = 'locked';
        } });
        return;
    }
    const steps = goalSteps(goal, owner);
    const at = steps.findIndex(step => !step.done);
    const step = steps[at];
    const move = step && !readOnly ? nextMove(step) : null;
    const inset = 9 * m.k;

    // The goal, beside its next step or above it in portrait
    const side = m.portrait ? { x: area.x, y: area.y, w: area.w, h: min(area.h * 0.27, 170 * m.k) }
        : { x: area.x, y: area.y, w: min(area.w * 0.29, 290 * m.k), h: min(area.h, 420 * m.k) };
    onPaper(() => {
        drawCard(side, 'done');
        const box = { x: side.x + inset, y: side.y + 6, w: side.w - inset * 2, h: side.h - 12 };
        const progress = step ? `Step ${at + 1} of ${steps.length}` : '[done] Discovered';
        const unpinW = m.portrait ? 96 * m.k : box.w;
        if (!readOnly) {
            buttons.push(new Button(box.x + box.w - unpinW, box.y + (m.portrait ? (box.h - m.btn) / 2 : box.h - m.btn), unpinW, m.btn, '[cross] Unpin', () => {
                playButtonSFX();
                setPin(null);
            }, 'quiet', 'unpin'));
            if (m.portrait) box.w -= unpinW + inset;
            else box.h -= m.btn + 5;
        }
        const nameH = 30 * m.k, lineH = 18 * m.k;
        const art = m.portrait ? { x: box.x, y: box.y, w: min(box.h * 0.7, box.w * 0.35), h: box.h } : { x: box.x, y: box.y + nameH, w: box.w, h: box.h - nameH - lineH };
        if (art.h >= 60 * m.k) drawStrainPortrait(goal, art);
        else drawStrainBadge(goal, art.x + art.w / 2, art.y + art.h / 2, min(art.w, art.h));
        const words = m.portrait ? { x: art.x + art.w + inset, w: box.w - art.w - inset, y: box.y + (box.h - nameH - lineH) / 2 } : { x: box.x, w: box.w, y: box.y };
        fill(...UI.ink);
        drawCardName('[goal] ' + goal, { x: words.x, y: words.y, w: words.w, h: nameH });
        textAlign(CENTER, CENTER);
        textStyle(BOLD);
        fill(...(step ? UI.brass : UI.sage));
        fitText(progress, words.x + words.w / 2, (m.portrait ? words.y + nameH : box.y + box.h - lineH) + lineH / 2, words.w, 14 * m.k);

        const r = m.portrait ? { x: area.x, y: side.y + side.h + m.gap, w: area.w, h: area.h - side.h - m.gap }
            : { x: side.x + side.w + m.gap, y: area.y, w: area.w - side.w - m.gap, h: side.h };
        drawCard(r);
        drawGoalStep({ x: r.x + inset, y: r.y + 5, w: r.w - inset * 2, h: r.h - 10 }, steps, at, move);
    });

    const go = { lab: '[breed] Open the Lab', store: '[seeds] Open Seed Store' };
    drawJournalFooter(null, 0, 'tracked', !step && !readOnly ? { id: 'choose', label: '[goal] Choose another', action: () => {
        playButtonSFX();
        setPin(null);
        journalView = 'collection';
        strainTab = 'locked';
    } } : move && move.to ? { id: 'follow', label: go[move.to], action: followGoal, strain: move.to === 'lab' ? step.strain : move.strain } : null);
}

// The next step: what to do, the way ahead, and each thing it asks for
function drawGoalStep(box, steps, at, move) {
    const m = metrics();
    const step = steps[at];
    const goal = steps[steps.length - 1].strain;
    let { y } = box;
    const strip = box.h >= 230 * m.k; // A badge for every step, where there is room
    if (strip) {
        const cell = min(box.w / steps.length, 52 * m.k), size = min(cell - 3, 44 * m.k);
        const x0 = box.x + (box.w - cell * steps.length) / 2;
        steps.forEach((s, i) => {
            const cx = x0 + cell * (i + 0.5), cy = y + size / 2 + 3;
            drawingContext.globalAlpha = s.done || i === at ? 1 : 0.45;
            drawStrainBadge(s.strain, cx, cy, size, s.kind === 'frost');
            drawingContext.globalAlpha = 1;
            if (i === at) {
                push();
                noFill();
                stroke(...UI.brass);
                strokeWeight(3);
                ellipse(cx, cy, size + 2, size + 2);
                pop();
            }
            textAlign(CENTER, CENTER);
            textStyle(BOLD);
            textSize(11 * m.k);
            fill(...(s.done ? UI.sage : i === at ? UI.brass : UI.soft));
            drawWords(s.done ? '[done]' : s.kind === 'frost' ? '[frost]' : `${i + 1}`, cx, cy + size / 2 + 9 * m.k);
        });
        y += size + 22 * m.k;
    }
    if (!step) {
        fill(...UI.ink);
        textStyle(NORMAL);
        fitParagraph(`${goal} is in your collection. Pick another strain to work towards.`, { ...box, y, h: box.y + box.h - y }, 17 * m.k);
        return;
    }
    const titleH = 22 * m.k, textH = min(38 * m.k, box.h * 0.22), thenH = 17 * m.k;
    textAlign(LEFT, CENTER);
    textStyle(BOLD);
    fill(...UI.brass);
    const badge = strip ? 0 : titleH;
    if (badge) drawStrainBadge(step.strain, box.x + badge / 2, y + titleH / 2, badge);
    fitText(step.kind === 'frost' ? `Next: grow a ${stepName(step)}` : `Next: breed ${step.strain}`, box.x + badge * 1.25, y + titleH / 2, box.w - badge * 1.25, 17 * m.k);
    y += titleH;
    textStyle(NORMAL);
    fill(...UI.ink);
    fitParagraph(move ? move.text : 'Continue this game to see what your plants and seeds can do.', { x: box.x, y, w: box.w, h: textH }, 14 * m.k, 9, LEFT);
    y += textH;

    // The steps after this one, by name while they fit
    const after = steps.slice(at + 1).filter(s => !s.done).map(stepName);
    if (after.length) {
        const shown = after.length > 3 ? [after[0], `${plural(after.length - 3, 'more step')}`, ...after.slice(-2)] : after;
        textAlign(LEFT, CENTER);
        fill(...UI.soft);
        fitText(`Then: ${shown.join(' → ')}`, box.x, y + thenH / 2, box.w, 12.5 * m.k);
        y += thenH;
    }
    if (!move) {
        fill(...UI.soft);
        fitParagraph(step.kind === 'frost' ? 'Outdoors during a frost' : recipeHint(step.strain), { x: box.x, y, w: box.w, h: box.y + box.h - y }, 14 * m.k);
        return;
    }

    // Requirements: two columns in landscape. A parent takes two lines, its name and what there is of it,
    // and so does anything too long for one.
    const needs = stepNeeds(step);
    const cols = m.portrait ? [needs] : [needs.filter(n => n.parent), needs.filter(n => !n.parent)];
    const colW = (box.w - 14 * m.k * (cols.length - 1)) / cols.length;
    const mark = 18 * m.k;
    textStyle(BOLD);
    textSize(12 * m.k);
    const twoLines = n => n.parent || wordsWidth(`${n.text}  ${n.value}`) > colW - mark;
    const lines = max(...cols.map(col => col.reduce((sum, n) => sum + (twoLines(n) ? 2 : 1), 0)));
    const lineH = min((box.y + box.h - y - 3) / lines, 24 * m.k), size = min(14 * m.k, lineH * 0.86);
    const tall = cols.map(col => col.map(twoLines));
    cols.forEach((col, c) => {
        const x = box.x + c * (colW + 14 * m.k);
        let ny = y + 3 + lineH / 2;
        for (let [i, n] of col.entries()) {
            textAlign(LEFT, CENTER);
            textStyle(BOLD);
            textSize(size);
            fill(...(n.lack ? UI.warn : UI.sage));
            drawWords(n.lack ? '[cross]' : '[check]', x, ny);
            if (tall[c][i]) {
                const art = n.strain ? min(lineH * 1.9, 40 * m.k) : 0;
                if (art) drawStrainBadge(n.strain, x + mark + art / 2, ny + lineH / 2, art);
                const left = mark + (art && art + 6), w = colW - left;
                textStyle(n.parent ? BOLD : NORMAL);
                fill(...UI.ink);
                fitText(n.text, x + left, ny, w, size);
                ny += lineH;
                textStyle(NORMAL);
                fill(...UI.soft);
                fitText(n.value, x + left, ny, w, size * 0.95);
            } else drawStat(n.text, n.value, x + mark, ny, colW - mark, size);
            ny += lineH;
        }
    });
}

// --- Next Move ---
// The one thing worth doing now, and how every job stands. Worked out from the story, the buyers, the
// orders and the stock each time it is drawn, so nothing of it is saved. It never names anybody the
// player has not met. A move is { title, text, go, order, wait }: go is a key of MOVES, order the one to
// pick in the Market, and wait says that only time will bring it on.
const MOVES = {
    field: { label: '[play] Back to the farm', run: () => { gameState = 'growing'; } },
    plant: { label: '[plant] Plant a seed', run: () => { gameState = 'growing'; plantNewSeed(); } },
    market: { label: '[sell] Open the Market', run: ({ order }) => {
        openStore();
        storeTab = 'sell';
        marketBuyer = order ? order.id : null;
        pageAnchors['store-sell'] = 0;
    } },
    plugs: { label: '[order] See The Plugs', run: () => { openStore(); storeTab = 'plugs'; } },
    seeds: { label: '[seeds] Open Seed Store', run: () => { openStore(); storeTab = 'seeds'; } },
    lab: { label: '[breed] Open the Lab', run: () => { clearLab(); gameState = 'hybridization'; } },
    meteor: { label: '[meteor] Investigate', run: investigateMeteor }, // These two ask first, here
    move: { label: '[indoor] Move indoors', run: requestMove }
};

// Jobs, and market orders that something has been kept for or delivered to. The soonest to end is first.
const activeContracts = () => [...openJobs(), ...player.market.filter(order => orderOpen(order) && !orderDone(order) && (order.got || player.harvestedWeed.some(batch => heldGrams(batch, order) > 0)))]
    .sort((a, b) => orderEnds(a) - orderEnds(b));

// Towards a harvest. indoors: it has to be grown there.
function growMove(indoors = false) {
    const ripe = plants.find(plant => plant.stage === 'harvest');
    if (ripe) return { go: 'field', title: 'Harvest what is ripe', text: `Your ${ripe.strain} is ready to cut.` };
    if (indoors && growLocation !== 'indoor') return plants.length ? { go: 'field', title: 'Empty the trays, then move indoors', text: 'Plants cannot be moved. Harvest what you have first.' }
        : { go: 'move', title: 'Move indoors', text: 'Every tray is empty, so you can move now.' };
    if (plants.length < trayCount()) return player.inventory.seeds.length ? { go: 'plant', title: 'Plant a seed', text: 'There is an empty tray, and you have seeds for it.' }
        : { go: 'seeds', title: 'Buy some seeds', text: 'There is an empty tray and nothing to put in it.' };
    return { go: 'field', title: 'Look after your plants', text: 'Every tray is full. A plant’s health on the day you cut it is the quality you get.' };
}

// The campaign's next step, or null when it asks for nothing now. Before the invitation it waits for the jobs: see nextMoveNow().
function storyMove() {
    if (player.story.mode !== 'story') return null;
    const wait = (title, text) => ({ go: 'field', title, text, wait: true });
    if (!talked('carton')) return { go: 'market', title: 'Drop in at the Market', text: 'There is something on a counter there that you ought to see.' };
    for (let [id, sales, before] of [['nina', 2, 'carton'], ['trent', 3, 'nina']]) {
        if (talked(id)) continue;
        const less = sales - stat('sales');
        if (less > 0) return { ...(saleMove() || growMove()), title: 'Make a sale', text: `Buyers talk. After ${less} more sale${less > 1 ? 's' : ''}, somebody else may have seen that white box.` };
        return daysSinceClue(before) > 0 ? { go: 'market', title: 'Ask about the white box', text: 'Somebody else at the Market has seen one.' }
            : wait('Give it a day', 'Somebody else may have seen that white box. Look in at the Market tomorrow.');
    }
    if (!talked('rival')) return wait('Find out who sells at half price', 'The accounts agree. Spend a day or two in the field, and it will come together.');
    const [next, ...more] = ['quality', 'reliable', 'rare'].filter(id => !reached(id));
    if (next) {
        const still = `Still to show Third Wave: ${more.length ? `${more.length + 1} things. Next, ` : ''}`;
        const own = player.harvestedWeed.some(batch => !STARTER_STRAINS.includes(batch.strain) && freeGrams(batch) > 0);
        const seed = player.inventory.seeds.some(({ strain }) => !STARTER_STRAINS.includes(strain));
        const bred = player.unlockedStrains.some(name => !STARTER_STRAINS.includes(name));
        return {
            quality: { go: 'market', title: 'Show them quality', text: `${still}a sale to Darnell or Nina, of something they have asked for.` },
            reliable: { go: 'market', title: 'Show them you deliver', text: `${still}a whole order, filled before it closes.` },
            rare: { title: 'Show them something rare', text: `${still}a sale of a strain you bred yourself. ${own ? 'You have some in stock.' : seed ? 'You have the seed for it.' : bred ? 'The Seed Store has your strains.' : 'The Genetics Lab is where to start.'}`,
                go: own ? 'market' : seed ? (plants.length < trayCount() ? 'plant' : 'field') : bred ? 'seeds' : 'lab' }
        }[next];
    }
    if (!talked('rival-won')) return wait('Let word get round', 'All three are done: quality, a whole order, and a strain of your own. Give the town a few days, in the field.');
    if (player.plugs.invite !== null && !talked('gray')) return wait('Keep an evening free', 'The town is won back, and whoever sent the invitation will have heard. Be in the field.');
    const { done, job, missed } = player.plugs.gray;
    if (talked('gray') && done === null && !job) return jobTrouble(GRAY) ? wait('Ask Mrs. Gray again tomorrow', `${GRAY.job.name} ran out. The offer stands.`)
        : { go: 'plugs', title: 'Take Mrs. Gray’s order', text: `${missed !== null ? 'It ran out, and the offer stands. ' : ''}${GRAY.job.size}g at ${GRAY.job.quality}% or better, in ${GRAY.job.days} days.` };
    if (done !== null && !talked('epilogue')) return wait('See Mrs. Gray off', 'Her order is filled. She is out in the lane.');
    return null;
}

// Towards six loyal buyers. wait: nothing for it now.
function buyerMove() {
    const open = PLUGS.filter(({ id }) => plugOf(id).loyal === null);
    const ask = open.find(plug => plugOf(plug.id).done === null && !jobTrouble(plug));
    if (ask) return { go: 'plugs', title: `Ask ${CAST[ask.id].name} about a job`, text: `“${ask.job.name}” is ${CAST[ask.id].name}’s. Finishing it is how a buyer turns loyal. ${PLUGS.length - open.length} of ${PLUGS.length} are.` };
    const order = player.market.find(o => orderOpen(o) && !orderDone(o) && open.some(({ id }) => id === whoOf(o)) && onHand(o).grams >= 1);
    if (order) return { go: 'market', order, title: `Sell to ${buyerName(order)}`, text: `You have ${onHand(order).grams}g of what ${buyerName(order)} is asking for. Filling the whole order earns favor.` };
    const stranger = open.find(({ id }) => plugOf(id).met === null);
    if (stranger && player.market.some(o => orderOpen(o) && plugOf(whoOf(o)).met === null)) return { go: 'market', title: 'Meet a new buyer', text: 'Somebody you have not met has an order up in the Market.' };
    return null;
}

function saleMove() {
    const batch = player.harvestedWeed.find(other => freeGrams(other) > 0);
    return batch ? { go: 'market', title: 'Sell your harvest', text: `You have ${freeGrams(batch)}g of ${batch.strain} that nobody has spoken for.` } : null;
}

// One batch settles what the rest has to be like, so a little of it is not worth sending early
const worthSending = (order, { grams, short }) => grams >= 1 && (order.kind !== 'batch' || !!gotOf(order).first || short === 0);

function nextMoveNow() {
    if (player.story.step !== null) return { go: 'field', title: 'Finish Earl’s tour', text: 'He is waiting by the plants. It takes a few minutes, and Skip ends it.' };
    if (meteorWaits()) return { go: 'meteor', title: 'See what came down', text: 'Something landed beyond the fence. It keeps, but it will not walk over here.' };
    if (!stat('harvests') && !player.harvestedWeed.length) return growMove(); // Nobody can be sold anything yet
    const jobs = activeContracts().map(order => ({ order, now: standing(order) }));
    const ready = jobs.find(({ order, now }) => worthSending(order, now));
    if (ready) {
        const { order, now } = ready;
        return { go: 'market', order, title: `Deliver to ${buyerName(order)}`, text: `${orderName(order)}: ${now.got}g of ${order.size}g delivered, and ${min(now.grams, now.left)}g more in stock that fits. ${now.short ? `After that, ${now.short}g still to grow` : 'That fills it'}. ${upper(daysLeft(order))}.` };
    }
    const story = storyMove(), invited = player.plugs.invite !== null;
    if (story && invited && !talked('rival-won')) story.text = `The invitation waits until the town is won back. ${story.text}`;
    if (story && (invited || story.go === 'market') && !(jobs.length && story.wait)) return story;
    if (jobs.length) {
        const [{ order, now }] = jobs, grow = growMove(order.kind === 'indoor');
        return { ...grow, text: `${now.short}g still to grow for ${buyerName(order)}. ${kindOf(order).wants(order)}. ${upper(daysLeft(order))}. ${grow.text}` };
    }
    const buyer = buyerMove();
    if (buyer) return buyer;
    if (story && !story.wait) return story;
    const later = story || (player.plugs.gray.done !== null && !jobTrouble(GRAY) ? { go: 'plugs', title: GRAY.again.name, text: 'Mrs. Gray takes more whenever you have it. There is no hurry.' } : null);
    const sale = saleMove();
    return sale || (plants.length < trayCount() || plants.some(({ stage }) => stage === 'harvest') ? growMove() : later || growMove());
}
const upper = text => text[0].toUpperCase() + text.slice(1);

// Worked out again here, as in followGoal()
function followNextMove() {
    const move = nextMoveNow();
    playButtonSFX(move.go === 'lab' ? 'lab' : undefined);
    if (!['move', 'meteor'].includes(move.go)) {
        previousGameState = 'paused';
        gamePaused = false;
    }
    MOVES[move.go].run(move);
}

function drawNextMove(area) {
    const m = metrics(), move = nextMoveNow(), jobs = activeContracts();
    const inset = 10 * m.k;
    const [left, right] = m.portrait ? [{ ...area, h: min(area.h * 0.32, 170 * m.k) }, { ...area, y: area.y + min(area.h * 0.32, 170 * m.k) + m.gap, h: area.h - min(area.h * 0.32, 170 * m.k) - m.gap }]
        : [{ ...area, y: area.y + max(0, area.h - 220 * m.k) / 2, w: area.w * 0.4, h: min(area.h, 220 * m.k) }, { ...area, x: area.x + area.w * 0.4 + m.gap, w: area.w * 0.6 - m.gap }];
    onPaper(() => {
        drawCard(left, 'live');
        const box = { x: left.x + inset, y: left.y + 6, w: left.w - inset * 2, h: left.h - 12 };
        const titleH = min(40 * m.k, box.h * 0.32);
        textAlign(LEFT, CENTER);
        textStyle(BOLD);
        fill(...UI.brass);
        fitParagraph(move.title, { ...box, h: titleH }, 18 * m.k, 11, LEFT);
        textStyle(NORMAL);
        fill(...UI.ink);
        fitParagraph(move.text, { ...box, y: box.y + titleH + 2, h: box.h - titleH - 2 }, 15 * m.k, 9, LEFT, TOP);
    });
    const grid = gridLayout(right, max(1, jobs.length), min(270 * m.k, right.w), 104 * m.k, 460 * m.k, 150 * m.k);
    const { page, items } = pageOf('next', jobs.length, grid);
    if (!jobs.length) {
        fill(...UI.soft);
        fitParagraph('No job is taken. What you owe a buyer, and what you have for it, is shown here.', { ...right, x: right.x + inset, w: right.w - inset * 2 }, 15 * m.k, 9);
    }
    for (let { index, cell } of items) drawContract(jobs[index], cell);
    drawFooter(grid, page, 'next', { label: '[back] Back', action: () => {
        playButtonSFX('close');
        gameState = 'paused';
    } }, { id: 'follow', label: MOVES[move.go].label, action: followNextMove });
}

// How one job or order stands. Pressing it opens the Market with its buyer picked.
function drawContract(order, r) {
    const m = metrics(), now = standing(order);
    const inset = 8 * m.k;
    onPaper(() => {
        drawCard(r, now.short ? 'plain' : 'done');
        const box = { x: r.x + inset, y: r.y + 4, w: r.w - inset * 2, h: r.h - 8 };
        const rowH = box.h / 5, size = min(14 * m.k, rowH * 0.8), y = i => box.y + rowH * (i + 0.5);
        const face = min(rowH * 1.9, 44 * m.k);
        drawPerson(whoOf(order), { x: box.x, y: box.y + (rowH * 2 - face) / 2, w: face, h: face }, true);
        const x = box.x + face + 6, w = box.w - face - 6, half = (box.w - 12 * m.k) / 2;
        textStyle(BOLD);
        drawStat(order.name ? `${buyerName(order)}: ${order.name}` : orderName(order), daysLeft(order), x, y(0), w, size);
        textAlign(LEFT, CENTER);
        textStyle(NORMAL);
        fill(...UI.ink);
        fitText(kindOf(order).wants(order), x, y(1), w, size);
        drawStat('Delivered', `${now.got} of ${order.size}g`, box.x, y(2), half, size);
        drawStat('Left', order.kind === 'variety' ? `${now.left}g, ${partsDone(order)}/${VARIETY} in` : `${now.left}g`, box.x + box.w - half, y(2), half, size);
        drawStat('In stock, fits', `${now.grams}g`, box.x, y(3), half, size);
        drawStat('Reserved', `${now.held}g`, box.x + box.w - half, y(3), half, size);
        textAlign(LEFT, CENTER);
        textStyle(BOLD);
        fill(...(now.short ? UI.warn : UI.sage));
        fitText(!now.short ? '[check] Enough in stock to fill it' : `[cross] ${now.short}g short${now.near ? `. ${now.near}` : ''}`, box.x, y(4), box.w, size);
    });
    const btn = new Button(r.x, r.y, r.w, r.h, '', () => {
        playButtonSFX();
        previousGameState = 'paused';
        gamePaused = false;
        MOVES.market.run({ order });
    }, 'quiet', 'contract-' + order.id);
    btn.ghost = true;
    buttons.push(btn);
}

// --- The indoor goal ---
// Grow a batch the indoor buyer takes, and sell it to them. Worked out like goalSteps(), from what
// is owned and growing now; only the day it was reached is kept.
const INDOOR_GRADE = 90; // Aimed for while no order says otherwise

function indoorGoal(owner = player) {
    const live = owner === player;
    const order = [...(owner.market || []), owner.plugs.buyers.nina.job].find(o => o && o.kind === 'indoor' && o.left >= 1 && (!live || orderOpen(o))) || null;
    const want = order ? order.quality : INDOOR_GRADE;
    const batch = owner.harvestedWeed.filter(b => b.location === 'indoor').sort((a, b) => (freeGrams(b, order) > 0) - (freeGrams(a, order) > 0) || b.quality - a.quality)[0] || null;
    // The ripe plant that is good enough, or else the healthiest
    const rank = p => p.health + (p.stage === 'harvest' && p.health >= want ? 100 : 0);
    const plant = live && plants.filter(p => p.location === 'indoor' && p.gender === 'female').sort((a, b) => rank(b) - rank(a))[0] || null;
    const stocked = !!batch && batch.quality >= want;
    const over = owner.journal.indoor !== null;
    const good = !!plant && floor(plant.health) >= want;
    const steps = [
        { text: 'Grow a female plant in the barn', done: over || stocked || !!plant },
        { text: `Raise it to ${want}% quality`, done: over || stocked || good },
        { text: 'Harvest it when it is ripe', done: over || stocked },
        { text: 'Sell it to Nina of Depot Street', done: over }
    ];
    return { live, order, want, batch, plant, stocked, over, steps };
}

// What to do now: { text, to }. to: 'upgrades', 'market' or 'lab' when that is the place to go.
function indoorMove({ order, want, batch, plant, stocked, over }) {
    if (over) return { to: 'lab', text: 'Goal reached. The same care earns more on a strain with a higher price: choose one to breed in the Genetics Lab.' };
    if (stocked && freeGrams(batch, order) <= 0) return { text: `Your ${batch.strain} is good enough, and reserved: ${heldWords(batch)}. Release it in the Market to sell it to Nina.` };
    if (stocked) return order ? { to: 'market', text: `Sell your ${batch.strain} to Nina of Depot Street. She pays ${money(order.premium)} a gram over its price.` }
        : { text: `Keep your ${batch.strain}, ${floor(batch.quality)}% quality. Nina of Depot Street has no order open now. Another buyer comes every ${ORDER_EVERY} days.` };
    if (growLocation !== 'indoor') return { text: plants.length ? 'Harvest every tray, then move indoors from the pause menu.' : 'Move indoors from the pause menu, then plant there.' };
    if (!plant) return plants.length >= trayCount() ? { text: 'Every tray holds a male plant, and those give only seeds. Harvest one and plant again.' }
        : { text: 'Plant a seed. About half grow into female plants, which give the harvest.' };
    const next = UPGRADES.find(item => item.water && !item.owned(player.inventory));
    const ripe = plant.stage === 'harvest';
    if (floor(plant.health) >= want) return { text: ripe ? `Harvest the ${plant.strain} now, while it is at ${floor(plant.health)}%.`
        : `The ${plant.strain} is good enough now. Keep it there: its health on the day you harvest is the quality.` };
    const n = plant.nutrients;
    const [worst] = [['Water it', 100 - plant.water], ['Feed it N, P and K', 100 - (n.nitrogen + n.phosphorus + n.potassium) / 3], ['Spray it', plant.pests]].sort((a, b) => b[1] - a[1]);
    return { to: next && 'upgrades', text: `${worst[0]}: that will raise the ${plant.strain} most.${ripe ? ' It is ripe, and will wait.' : ''}${next ? ` ${next.name} (${money(next.cost)}) would help the barn next.` : ''}` };
}

// Go there. Worked out again here, as in followGoal().
function followIndoorGoal() {
    const goal = indoorGoal();
    const { to } = indoorMove(goal);
    if (!to) return;
    playButtonSFX(to === 'lab' ? 'lab' : undefined);
    previousGameState = 'paused';
    gamePaused = false;
    if (to === 'lab') {
        clearLab();
        gameState = 'hybridization';
        return;
    }
    openStore();
    storeTab = to === 'market' ? 'sell' : 'upgrades';
    if (to === 'market') marketBuyer = goal.order.id;
}

function drawIndoorGoal(area, owner, readOnly) {
    const m = metrics();
    const goal = indoorGoal(owner);
    const { steps, plant, batch, want, order, over } = goal;
    const inv = owner.inventory;
    const move = readOnly ? null : indoorMove(goal);
    const inset = 9 * m.k;
    const [left, right] = m.portrait ? [{ ...area, h: area.h * 0.45 }, { ...area, y: area.y + area.h * 0.45 + m.gap, h: area.h * 0.55 - m.gap }]
        : [{ ...area, w: area.w * 0.5, h: min(area.h, 340 * m.k) }, { ...area, x: area.x + area.w * 0.5 + m.gap, w: area.w * 0.5 - m.gap, h: min(area.h, 340 * m.k) }];

    // What to do, and the four steps
    onPaper(() => {
        drawCard(left, over ? 'done' : 'live');
        const box = { x: left.x + inset, y: left.y + 5, w: left.w - inset * 2, h: left.h - 10 };
        const titleH = min(24 * m.k, box.h * 0.17), textH = min(62 * m.k, box.h * 0.36);
        textAlign(LEFT, CENTER);
        textStyle(BOLD);
        fill(...(over ? UI.sage : UI.brass));
        fitText(over ? `[done] Premium indoor batch • Day ${owner.journal.indoor}` : '[quality] Grow a premium indoor batch', box.x, box.y + titleH / 2, box.w, 17 * m.k);
        textStyle(NORMAL);
        fill(...UI.ink);
        fitParagraph(move ? move.text : over ? 'Goal reached in this game.' : 'Continue this game to see how your plants are doing.', { x: box.x, y: box.y + titleH, w: box.w, h: textH }, 14.5 * m.k, 9, LEFT);
        const stepH = min((box.h - titleH - textH) / steps.length, 32 * m.k);
        const at = steps.findIndex(step => !step.done);
        steps.forEach((step, i) => {
            textAlign(LEFT, CENTER);
            textStyle(i === at ? BOLD : NORMAL);
            fill(...(step.done ? UI.sage : i === at ? UI.brass : UI.soft));
            fitText(`${step.done ? '[check]' : i === at ? '[next]' : '[more]'} ${step.text}`, box.x, box.y + titleH + textH + stepH * (i + 0.5), box.w, min(15 * m.k, stepH * 0.8));
        });

        // The plant that is closest, what its quality is made of, and what the barn has to keep it up
        drawCard(right);
        const r = { x: right.x + inset, y: right.y + 5, w: right.w - inset * 2, h: right.h - 10 };
        const rows = [];
        // Water, feed and pests share what may be missing; one of them can take up to half of it
        const spare = (100 - want) * 2;
        const part = (icon, name, value, short) => rows.push([`[${icon}] ${name}`, value, short <= spare]);
        if (plant && !goal.stocked) {
            const n = plant.nutrients;
            rows.push([`[plant] ${plant.strain}`, `${floor(plant.health)}% of ${want}%`, floor(plant.health) >= want]);
            part('water', 'Water', `${floor(plant.water)}%`, 100 - plant.water);
            for (let feed of FEEDS) part(feed, CARE_NAMES[feed], `${floor(n[feed])}%`, 100 - n[feed]);
            part('pests', 'Pests', pestPercent(plant.pests), plant.pests);
        } else if (batch) rows.push([`[harvest] ${batch.strain}, indoors`, `${floor(batch.quality)}% of ${want}%`, batch.quality >= want]);
        else rows.push(['[plant] Female plant indoors', 'none yet', false]);
        const kit = UPGRADES.filter(u => u.water);
        const next = kit.find(u => !u.owned(inv));
        const fits = r.h / (rows.length + kit.length + 1) >= 15 * m.k; // Else only the next one to buy
        for (let item of kit.filter(u => fits || u === next)) {
            rows.push([`[${item.icon}] ${item.name}`, !item.owned(inv) ? money(item.cost) : item.id === 'reservoir' ? `${floor(inv.tank)} of ${RESERVOIR.holds}` : 'owned', item.owned(inv) ? true : null]);
        }
        rows.push(['[indoor] Nina’s order', order ? `${order.quality}%+, +${money(order.premium)}/g, ${readOnly ? `${floor(order.left)}g` : daysLeft(order)}` : 'no order now', order ? true : null]);
        const rowH = min(r.h / rows.length, 32 * m.k), mark = 18 * m.k, size = min(15 * m.k, rowH * 0.82);
        rows.forEach(([label, value, ok], i) => {
            const y = r.y + rowH * (i + 0.5);
            textAlign(LEFT, CENTER);
            textStyle(BOLD);
            textSize(size);
            fill(...(ok ? UI.sage : ok === null ? UI.soft : UI.warn)); // Upgrades and orders help, but nothing is wrong without them
            drawWords(ok ? '[check]' : ok === null ? '[more]' : '[cross]', r.x, y);
            drawStat(label, value, r.x + mark, y, r.w - mark, size);
        });
    });

    const go = { upgrades: '[upgrade] See upgrades', market: '[sell] Open the Market', lab: '[breed] Open the Lab' };
    drawJournalFooter(null, 0, 'indoor', move && move.to ? { id: 'follow', label: go[move.to], action: followIndoorGoal } : null);
}

function drawActivity(area, owner) {
    const m = metrics();
    const { log } = owner.journal;
    const grid = gridLayout(area, log.length, 290 * m.k, 50 * m.k, 520 * m.k, 66 * m.k);
    const { page, items } = pageOf('activity', log.length, grid);
    if (!log.length) {
        fill(...UI.ink);
        fitParagraph('Nothing here yet. Crosses, first FROST+ harvests, the indoor goal, filled market orders and anything that goes wrong in the field are written down as they happen. Strains found earlier are in the Collection.',
            { ...area, x: area.x + m.pad, w: area.w - m.pad * 2 }, 17 * m.k);
    }
    onPaper(() => {
        for (let { index, cell: r } of items) {
            const e = log[index];
            const [title, detail] = MISHAPS[e.kind] ? mishapStory(e) : {
                cross: () => [`[breed] Bred ${e.strain}`, `${e.isNew ? 'New strain • ' : ''}${e.parents.join(' × ')}`],
                frost: () => [`[frost] First FROST+ ${e.strain}`, 'Documented in the Collection'],
                indoor: () => ['[quality] First premium indoor sale', `${e.strain} • ${e.quality}% quality`],
                landing: () => ['[meteor] Something came down', owner.meteor.claimed === null ? 'Objective: go and look. It still glows beyond the fence' : 'A meteor, beyond the fence'],
                meteor: () => [`[ready] Found ${e.strain}`, 'Secret strain • One sprouted seed, from beyond the fence'],
                order: () => [`[order] Filled a ${e.size}g order`, `${CAST[e.who || (e.buyer === 'indoor' ? 'marty' : ORDER_KINDS.find(k => k.kind === e.buyer).who)].title} • ${e.strain}`], // Marty had the indoor orders before Nina came
                loyal: () => [`[achievements] ${CAST[e.who].name} is loyal`, `For good • ${e.strain}`]
            }[e.kind]();
            drawCard(r);
            const badge = r.h - 10, x = r.x + badge + 14, dayW = 52 * m.k;
            if (e.kind === 'landing') drawMenuIcon('meteor', r.x + 7 + badge / 2, r.y + r.h / 2, badge * 0.66, UI.brass);
            else drawStrainBadge(e.strain, r.x + 7 + badge / 2, r.y + r.h / 2, badge, e.kind === 'frost');
            textAlign(LEFT, CENTER);
            textStyle(BOLD);
            fill(...UI.ink);
            fitText(title, x, r.y + r.h * 0.32, r.x + r.w - 10 - dayW - x, 15 * m.k);
            textStyle(NORMAL);
            fill(...UI.soft);
            fitText(detail, x, r.y + r.h * 0.7, r.x + r.w - 10 - x, 12.5 * m.k);
            textAlign(RIGHT, CENTER);
            fitText(`Day ${e.day}`, r.x + r.w - 9, r.y + r.h * 0.32, dayW, 13 * m.k);
        }
    });
    drawJournalFooter(grid, page, 'activity');
}

// === RECIPES ===
// What a recipe can ask for beyond its two parents. hint: its part of the one-line recipe. text: the
// requirement. lack: what is wrong now, or null when it is met. parents: the plants chosen, 0 to 2.
const RECIPE_NEEDS = {
    place: {
        hint: place => `${place}s`,
        text: place => `Growing ${place}s`,
        lack: place => growLocation === place ? null : `you are ${growLocation}s`
    },
    frost: {
        hint: () => 'outdoors during a frost',
        text: () => 'Outdoors during a frost',
        lack: () => growLocation !== 'outdoor' ? 'you are indoors' : weather.current !== 'frost' ? 'no frost right now' : null
    },
    health: {
        hint: least => `with both at ${least}% health or more`,
        text: least => `Both parents at ${least}% health or more`,
        lack: (least, parents) => {
            const weak = parents.filter(p => p.health < least);
            if (weak.length) return weak.map(p => `${p.strain} is at ${floor(p.health)}%`).join(', ');
            return parents.length < 2 ? 'choose both parents' : null;
        }
    },
    frostPlus: {
        hint: () => '', // Told with the parent's name
        text: strain => `${strain} is FROST+`,
        lack: (strain, parents) => {
            const found = parents.filter(p => p.strain === strain);
            if (found.some(p => p.isFrostPlus())) return null;
            return found.length ? 'this one is not' : 'not chosen yet';
        }
    }
};

function recipeHint(name) {
    const { parents, needs } = strainDatabase[name];
    if (!parents) return strainDatabase[name].secret ? 'Secret strain' : 'Starter strain - Always available';
    const [a, b] = parents.map(strain => (needs.frostPlus === strain ? 'FROST+ ' : '') + strain);
    const rest = Object.keys(needs).map(key => RECIPE_NEEDS[key].hint(needs[key])).filter(Boolean);
    return [a === b ? `Cross ${a} with itself` : `Cross ${a} + ${b}`, ...rest].join(' ');
}

// The parents a recipe still wants beside these plants, or null if one of them has no part in it
function parentsLeft(name, parents) {
    const left = [...(strainDatabase[name].parents || [])];
    for (let { strain } of parents) {
        const at = left.indexOf(strain);
        if (at === -1) return null;
        left.splice(at, 1);
    }
    return left;
}

// Every strain these one or two plants could be parents of
function recipesWith(parents) {
    return parents.length ? Object.keys(strainDatabase).filter(name => parentsLeft(name, parents)) : [];
}

// Everything a recipe asks for: [{ text, lack }], with lack null where it is met
function recipeChecks(name, parents) {
    const { parents: pair, needs } = strainDatabase[name];
    const chosen = parents.map(p => p.strain);
    return [
        ...pair.map(strain => {
            const at = chosen.indexOf(strain);
            if (at !== -1) chosen.splice(at, 1);
            return { text: `${strain} parent`, lack: at === -1 ? 'not chosen yet' : null };
        }),
        ...Object.keys(needs).map(key => ({ text: RECIPE_NEEDS[key].text(needs[key]), lack: RECIPE_NEEDS[key].lack(needs[key], parents) }))
    ];
}

const breedable = plant => plants.includes(plant) && plant.stage === 'harvest';

// Why this cross cannot be made now, or null if it can
function crossTrouble(parents, target) {
    if (parents.length !== 2 || parents[0] === parents[1]) return 'Choose two parent plants first';
    if (!parents.every(breedable)) return 'A parent plant is no longer available';
    if (!recipesWith(parents).length) return `No known strain from ${parents[0].strain} × ${parents[1].strain}`;
    if (!target) return 'Choose which strain to breed';
    if (!recipesWith(parents).includes(target)) return `These parents cannot make ${target}`;
    const failed = recipeChecks(target, parents).find(check => check.lack);
    if (!failed) return null;
    const { place, frost } = strainDatabase[target].needs;
    const move = (place && place !== growLocation) || (frost && growLocation !== 'outdoor');
    return `${failed.text}: ${failed.lack}${move ? '. Empty every tray, then move from the pause menu' : ''}`;
}

// === GENETICS LAB ===
let labParents = [null, null]; // Plants in the two slots
let labTarget = null; // The strain to breed
let labSlot = null; // The slot a plant is being chosen for, or null on the main view

function clearLab() {
    labParents = [null, null];
    labTarget = labSlot = null;
}

const parentsChosen = () => labParents.filter(Boolean);

// Choices outlast a visit, so that a player can go and wait for frost. Drop any that no longer stand.
function tidyLab() {
    labParents = labParents.map(plant => plant && breedable(plant) ? plant : null);
    const recipes = recipesWith(parentsChosen());
    if (!recipes.includes(labTarget)) labTarget = null;
    if (labParents[0] && labParents[1] && recipes.length === 1) labTarget = recipes[0];
}

function drawHybridizationScreen() {
    push();
    drawMenuBackdrop();
    buttons = [];
    textFont(UI_FONT);
    tidyLab();
    if (labSlot === null) drawLab();
    else drawParentPicker();
    pop();
}

function drawLab() {
    const m = metrics();
    const area = drawHeader('Genetics Lab', growLocation === 'indoor' ? '[indoor] Growing indoors' : `[outdoor] Outdoors • ${WEATHER_LABELS[weather.current]}`);
    area.h -= m.btn + m.gap;

    // Parents on the left with recipes beside them, or above them in portrait
    const slots = m.portrait ? { w: (area.w - m.gap) / 2, h: min(area.h * 0.32, 180 * m.k) }
        : { w: min(area.w * 0.34, 270 * m.k), h: min((area.h - m.gap) / 2, 230 * m.k) };
    labParents.forEach((plant, i) => drawParentSlot({
        x: area.x + (m.portrait ? i * (slots.w + m.gap) : 0), y: area.y + (m.portrait ? 0 : i * (slots.h + m.gap)), ...slots
    }, i));
    const list = m.portrait ? { x: area.x, y: area.y + slots.h + m.gap, w: area.w, h: area.h - slots.h - m.gap }
        : { x: area.x + slots.w + m.gap, y: area.y, w: area.w - slots.w - m.gap, h: area.h };

    const parents = parentsChosen();
    const recipes = recipesWith(parents);
    let grid = null, page = 0;
    if (recipes.length) {
        grid = gridLayout(list, recipes.length, 185 * m.k, 126 * m.k, 440 * m.k, 330 * m.k);
        let items;
        ({ page, items } = pageOf('recipes', recipes.length, grid));
        for (let { index, cell } of items) drawRecipeCard(cell, recipes[index], parents);
    } else {
        const ready = plants.filter(breedable).length;
        fill(...UI.ink);
        fitParagraph(parents.length === 2 ? `No known strain comes from ${parents[0].strain} × ${parents[1].strain}. Try another pair.`
            : parents.length ? `No recipe uses ${parents[0].strain}.`
            : ready < 2 ? `Two plants must be ready to harvest before they can be crossed. Ready now: ${ready}.`
            : 'Choose a parent to see every strain it can make.', { ...list, x: list.x + m.pad, w: list.w - m.pad * 2 }, 17 * m.k);
    }

    const trouble = crossTrouble(parents, labTarget);
    drawFooter(grid, page, 'recipes', { label: '[back] Back', action: () => {
        playButtonSFX('close');
        gameState = 'growing';
    } }, {
        id: 'cross', label: parents.length === 2 && recipes.length && !labTarget ? '[breed] Pick a strain' : '[breed] Cross-breed', dimmed: !!trouble, strain: labTarget, action: requestCross
    });
}

function drawParentSlot(r, i) {
    const m = metrics();
    const plant = labParents[i];
    if (plant) drawParentCard(r, plant, `Parent ${i + 1}`, true);
    else {
        push();
        drawCard(r, 'empty');
        textAlign(CENTER, CENTER);
        textStyle(BOLD);
        fill(...UI.ink);
        fitText(`Parent ${i + 1}`, r.x + r.w / 2, r.y + r.h * 0.38, r.w - 16, 16 * m.k);
        fill(...UI.brass);
        fitText('[plant] Choose a plant', r.x + r.w / 2, r.y + r.h * 0.62, r.w - 16, 14 * m.k);
        pop();
    }
    const btn = new Button(r.x, r.y, r.w, r.h, '', () => {
        playButtonSFX('lab');
        labSlot = i;
        pageAnchors.parents = 0;
    }, 'quiet', 'slot-' + i);
    btn.ghost = true;
    buttons.push(btn);
}

// A plant as a parent: art, sex, health and FROST+. note: the line in its corner
function drawParentCard(r, plant, note, picked) {
    const m = metrics();
    const inset = 7 * m.k, nameH = 25 * m.k;
    const frosty = plant.isFrostPlus();
    push();
    drawCard(r, picked ? 'picked' : 'plain');
    fill(...(picked ? UI.brass : UI.ink));
    drawCardName(plant.strain, { x: r.x + inset, y: r.y + 2, w: r.w - inset * 2, h: nameH });
    const body = { x: r.x + inset, y: r.y + nameH + 3, w: r.w - inset * 2, h: r.h - nameH - 9 };
    const tall = body.h >= 60 * m.k;
    const artW = tall ? min(body.h * 0.53, body.w * (body.w >= 160 * m.k ? 0.46 : 0.38)) : min(body.h, body.w * 0.36);
    if (tall) drawStrainPortrait(plant.strain, { ...body, w: artW });
    else drawStrainBadge(plant.strain, body.x + artW / 2, body.y + body.h / 2, artW);

    const x = body.x + artW + inset, w = r.x + r.w - inset - x;
    const lines = [note, plant.gender === 'female' ? '♀ Female' : '♂ Male', `Health: ${floor(plant.health)}%`];
    const lineH = min(body.h / (lines.length + (frosty ? 1 : 0)), 22 * m.k);
    let y = body.y + (body.h - lineH * (lines.length + (frosty ? 1 : 0))) / 2 + lineH / 2;
    textAlign(LEFT, CENTER);
    lines.forEach((line, i) => {
        textStyle(i ? NORMAL : BOLD);
        fill(...(i ? UI.ink : UI.soft));
        fitText(line, x, y, w, min(14 * m.k, lineH * 0.88));
        y += lineH;
    });
    if (frosty) drawFrostPlusTag(x + min(w, 74 * m.k) / 2, y, min(w, 74 * m.k), min(lineH, 17 * m.k));
    pop();
}

// One strain the parents could make, and each thing it asks for. Tapping it makes it the target.
function drawRecipeCard(r, name, parents) {
    const m = metrics();
    const picked = labTarget === name;
    const checks = recipeChecks(name, parents);
    const met = checks.filter(check => !check.lack).length;
    const inset = 8 * m.k, nameH = 25 * m.k, footH = 19 * m.k;
    push();
    drawCard(r, picked ? 'picked' : 'plain');
    fill(...strainDatabase[name].color);
    rect(r.x + inset, r.y + nameH, r.w - inset * 2, 2, 1);
    fill(...(picked ? UI.brass : UI.ink));
    drawCardName((picked ? '[check] ' : '') + name, { x: r.x + inset, y: r.y + 1, w: r.w - inset * 2, h: nameH - 2 });

    const body = { x: r.x + inset, y: r.y + nameH + 6, w: r.w - inset * 2, h: r.h - nameH - footH - 10 };
    const tall = body.h >= 90 * m.k && body.w >= 165 * m.k;
    const artW = tall ? min(body.h * 0.53, body.w * 0.36) : min(body.h * 0.8, body.w * 0.22, 54 * m.k);
    if (tall) drawStrainPortrait(name, { ...body, w: artW });
    else drawStrainBadge(name, body.x + artW / 2, body.y + body.h / 2, artW);

    const x = body.x + artW + inset, w = r.x + r.w - inset - x;
    const rowH = min(body.h / checks.length, 44 * m.k);
    const mark = 18 * m.k;
    let y = body.y + (body.h - rowH * checks.length) / 2;
    for (let { text: need, lack } of checks) {
        textStyle(BOLD);
        textAlign(LEFT, CENTER);
        fill(...(lack ? UI.warn : UI.sage));
        textSize(14 * m.k);
        drawWords(lack ? '[cross]' : '[check]', x, y + rowH / 2);
        textStyle(NORMAL);
        fill(...(lack ? UI.warn : UI.ink));
        fitParagraph(lack ? `${need}: ${lack}` : need, { x: x + mark, y, w: w - mark, h: rowH - 2 }, 13 * m.k, 9, LEFT);
        y += rowH;
    }

    const ready = met === checks.length;
    textStyle(BOLD);
    textAlign(CENTER, CENTER);
    fill(...(ready ? UI.sage : UI.brass));
    fitText(`${player.unlockedStrains.includes(name) ? 'In your collection' : 'New strain'} • ${ready ? '[ready] Ready' : `${met} of ${checks.length} met`}`,
        r.x + r.w / 2, r.y + r.h - footH / 2 - 2, r.w - inset * 2, 12.5 * m.k);
    pop();

    const btn = new Button(r.x, r.y, r.w, r.h, '', () => {
        playButtonSFX('lab');
        labTarget = name;
    }, 'quiet', 'recipe-' + name);
    btn.ghost = true;
    buttons.push(btn);
}

function drawParentPicker() {
    const m = metrics();
    const ready = plants.filter(breedable);
    const area = drawHeader(`Choose parent ${labSlot + 1}`, 'Plants ready to harvest');
    area.h -= m.btn + m.gap;
    const done = { label: '[back] Back', action: () => {
        playButtonSFX('close');
        labSlot = null;
    } };
    if (!ready.length) {
        fill(...UI.ink);
        fitParagraph('No plants are ready to harvest yet.', area, 18 * m.k);
        drawFooter(null, 0, 'parents', done);
        return;
    }
    const grid = gridLayout(area, ready.length, 150 * m.k, 130 * m.k, 260 * m.k, 260 * m.k);
    const { page, items } = pageOf('parents', ready.length, grid);
    for (let { index, cell: r } of items) {
        const plant = ready[index];
        const at = labParents.indexOf(plant);
        drawParentCard({ ...r, h: r.h - m.btn - 6 }, plant, at === -1 ? '[ready] Ready' : `Parent ${at + 1}`, at !== -1);
        const btn = new Button(r.x, r.y + r.h - m.btn, r.w, m.btn, at === labSlot ? '[cross] Remove' : at === -1 ? '[check] Choose' : `[done] Parent ${at + 1}`, () => {
            playButtonSFX('lab');
            labParents[labSlot] = at === labSlot ? null : plant;
            labSlot = null;
        }, at === labSlot ? 'quiet' : 'primary', 'parent-' + plants.indexOf(plant));
        btn.enabled = at === -1 || at === labSlot;
        btn.done = !btn.enabled;
        buttons.push(btn);
    }
    drawFooter(grid, page, 'parents', done);
}

const HYBRID_SEEDS = [2, 5]; // Fewest and most from one cross

// Say what the cross will cost before making it
function requestCross() {
    const parents = parentsChosen(), target = labTarget;
    const trouble = crossTrouble(parents, target);
    if (trouble) {
        addNotification(trouble, 'error');
        return;
    }
    const about = p => `${p.strain} ${p.gender === 'female' ? '♀' : '♂'}${p.isFrostPlus() ? ' FROST+' : ''} • ${floor(p.health)}%`;
    openModal({
        title: `Breed ${target}?`,
        text: 'This uses up both parent plants. They cannot be harvested afterwards.',
        rows: [['Uses up', about(parents[0])], ['Uses up', about(parents[1])], ['You get', `${HYBRID_SEEDS.join(' to ')} seeds`]],
        strain: target, confirm: '[breed] Cross-breed', run: () => performHybridization(parents, target), focusAfter: 'escape'
    });
}

// Make the cross, if everything it was confirmed on still holds. Otherwise nothing changes.
function performHybridization(parents, target) {
    const trouble = crossTrouble(parents, target);
    if (trouble) {
        addNotification(`${trouble}. Nothing was used.`, 'error');
        return false;
    }
    plants = plants.filter(plant => !parents.includes(plant));
    if (parents.includes(selectedPlant)) selectedPlant = null;
    clearLab();

    const count = floor(random(HYBRID_SEEDS[0], HYBRID_SEEDS[1] + 1));
    const quality = (parents[0].health + parents[1].health) / 200;
    for (let i = 0; i < count; i++) player.inventory.seeds.push({ strain: target, gender: null, quality });
    const isNew = !player.unlockedStrains.includes(target);
    logJournal({ kind: 'cross', strain: target, parents: parents.map(plant => plant.strain), isNew });
    if (isNew) {
        player.unlockedStrains.push(target);
        addNotification(`[ready] Unlocked new strain: ${target}!`, 'success', { strain: target });
    }
    addNotification(`[seeds] Created ${count} ${target} seeds!`, 'success', { strain: target });
    gameState = 'growing';
    recordAchievement({ hybrids: 1 });
    storyDid('hybrid');
    return true;
}

// === POINTER AND KEYBOARD INPUT ===
let pointer = { x: -1, y: -1 }; // Canvas coordinates, for hover
let pressed = { id: null, state: '', held: false, until: 0 }; // The button being pressed, or just pressed
let focusId = null; // Keyboard-focused target; buttons are rebuilt each frame, ids are stable
let focusVisible = false; // Ringed only while the keyboard is in use
let focusState = null; // Screen that focusId belongs to

// p5's mousePressed/touchStarted are deliberately not defined: with both, one tap could
// arrive twice. A single pointerdown covers mouse, touch and pen exactly once.
function setupInput(canvas) {
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'application');
    canvas.setAttribute('aria-label', 'CANNA-CULTIVATOR game. Tab or arrow keys move, Enter activates, Escape goes back.');

    const track = e => {
        const box = canvas.getBoundingClientRect();
        pointer.x = (e.clientX - box.left) * width / box.width;
        pointer.y = (e.clientY - box.top) * height / box.height;
    };
    canvas.addEventListener('pointerdown', e => {
        if (!e.isPrimary || e.button !== 0) return;
        track(e);
        pointerKind = e.pointerType || 'mouse';
        focusVisible = false;
        handlePress(pointer.x, pointer.y);
    });
    canvas.addEventListener('pointerup', e => {
        if (e.isPrimary && trim) trim.drag = null;
        if (!e.isPrimary || !(pressed.held || earlyPress)) return;
        track(e);
        if (earlyPress) earlyPress.release = { x: pointer.x, y: pointer.y };
        else handleRelease(pointer.x, pointer.y);
    });
    canvas.addEventListener('pointercancel', () => {
        pressed.held = false;
        earlyPress = null;
        if (trim) trim.drag = null;
    });
    canvas.addEventListener('pointermove', e => {
        track(e);
        if (!trim || !trim.drag || !e.isPrimary) return;
        if (e.buttons === 0) trim.drag = null; // Let go outside the window
        else trimMove(pointer.x, pointer.y);
    });
    const clear = e => {
        if (e.type === 'pointerleave' || e.pointerType !== 'mouse') pointer = { x: -1, y: -1 };
    };
    for (let type of ['pointerup', 'pointercancel', 'pointerleave']) canvas.addEventListener(type, clear);
    window.addEventListener('keydown', handleKey);
}

// Run a control's action, then drop the hit targets until the next frame rebuilds them. Their
// actions belong to the state before this press: on a slow frame a second one could sell, harvest
// or spend twice, or land on controls that are gone.
// by: the press behind it, { x, y } or { key }.
function activate(target, by) {
    const before = gameState;
    const asked = modal;
    const earlier = [...notifications];
    pressed = { id: target.id, state: before, held: false, until: millis() + 130 };
    pressSounds(target.action);
    buzz('tap'); // Gives way to a pulse from the action itself
    buttons = [];
    if (gameState === before && modal === asked) { // Tabs, pages and care stay immediate
        targetsDue = 'same';
        if (ONE_AT_A_TIME.test(target.id)) guardRepeats(by);
        if (LAYOUT_CHANGES.test(target.id)) guardRepeats(by, REPEAT_LIMIT_MS);
        if (/^sell-|^sale-/.test(target.id)) guardRepeats(by, Infinity); // The next batch moves up: wait for a real pause
        return;
    }
    targetsDue = 'new';
    notificationBounds = [];
    guardRepeats(by, REPEAT_LIMIT_MS);
    if (gameState === before) return;
    leaveNotifications(earlier);
    beginTransition(before);
}

// Until the next frame there is nothing to hit. A press meant for the screen that is still there
// waits for that frame. One made as the screen changes was meant for the old screen, and is dropped.
let targetsDue = null; // 'same' or 'new' screen, or null when buttons are current
let earlyPress = null; // { x, y, release }

function targetsReady() {
    targetsDue = null;
    if (!earlyPress) return;
    const { x, y, release } = earlyPress;
    earlyPress = null;
    handlePress(x, y);
    if (release && pressed.held) handleRelease(release.x, release.y);
}

function handlePress(x, y) {
    resumeAudio();
    lastInputAt = performance.now();
    if (isRepeat({ x, y })) return;
    // A tap on a message puts it away at once, without waiting for a frame
    const hit = notificationBounds.find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (hit && performance.now() < hit.until && notifications.includes(hit.notif)) {
        notifications = notifications.filter(n => n !== hit.notif);
        notificationBounds = [];
        playButtonSFX('close');
        return;
    }
    if (targetsDue) {
        if (targetsDue === 'same') earlyPress = { x, y };
        return;
    }
    if (!modal) focusId = null;
    // Handle button clicks
    const btn = buttons.find(b => b.isClicked(x, y));
    if (btn) {
        pressed = { id: btn.id, state: gameState, held: true, until: 0, x, y };
        return;
    }

    if (gameState === 'trim' && !modal) return trimDown(x, y);

    // Handle plant selection in growing screen
    if (gameState === 'growing' && !modal) {
        const { details: d, field, story: s } = growingLayout();
        if (y < field.y || y > field.y + field.h) return; // Gaps between controls
        if (selectedPlant && x > d.x && x < d.x + d.w && y > d.y && y < d.y + d.h) return;
        if (s && y < s.y + s.h + 4 && x > s.x && x < s.x + s.w) return;
        selectPlant(plants.find(p => p.isClicked(x, y)) || null);
    }
}

// Buttons act when let go. Sliding off first cancels the press.
function handleRelease(x, y) {
    const { id, state, x: fromX, y: fromY } = pressed;
    pressed.held = false;
    if (state !== gameState) return;
    const btn = buttons.find(b => b.id === id && b.isClicked(x, y));
    if (!btn) return;
    resumeAudio();
    activate(btn, { x: fromX, y: fromY });
}

function selectPlant(plant) {
    if (plant && plant !== selectedPlant) playButtonSFX();
    for (let p of plants) p.selected = p === plant;
    selectedPlant = plant;
    if (plant) storyDid('select');
}

// Everything the keyboard can reach on the current screen
function focusTargets() {
    return buttons.filter(b => b.enabled);
}

function handleKey(e) {
    if (gameState === 'openingCredits' || e.ctrlKey || e.metaKey || e.altKey) return;
    resumeAudio();
    lastInputAt = performance.now();
    if (isRepeat({ key: e.key })) {
        if (/^(Enter| |Escape|Tab|Page(Up|Down)|Arrow\w+)$/.test(e.key)) e.preventDefault();
        return;
    }
    focusVisible = true;
    pointerKind = 'keys';
    const press = id => {
        const btn = buttons.find(b => b.id === id && b.enabled);
        if (btn && !e.repeat) activate(btn, { key: e.key });
        if (btn) e.preventDefault();
    };
    if (e.key === 'Escape') return press(modal ? 'modal-cancel' : 'escape');
    if (e.key === 'PageUp') return press('prev');
    if (e.key === 'PageDown') return press('next');

    if (focusState !== gameState) focusId = null;
    focusState = gameState;
    const targets = focusTargets();
    const at = targets.findIndex(t => t.id === focusId);

    if (e.key === 'Enter' || e.key === ' ') {
        if (at !== -1 && !e.repeat) activate(targets[at], { key: e.key });
        e.preventDefault();
        return;
    }
    const back = e.key === 'ArrowLeft' || e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey);
    const forward = e.key === 'ArrowRight' || e.key === 'ArrowDown' || (e.key === 'Tab' && !e.shiftKey);
    if (!back && !forward) return;
    if (!targets.length) return e.preventDefault(); // A new screen is about to draw: keep focus here

    let next = at === -1 ? (back ? targets.length - 1 : 0) : at + (back ? -1 : 1);
    if (next < 0 || next >= targets.length) {
        if (e.key === 'Tab' && !modal) { // Let Tab leave the canvas at either end
            focusId = null;
            return;
        }
        next = (next + targets.length) % targets.length;
    }
    focusId = targets[next].id;
    e.preventDefault();
}

function drawFocusRing() {
    if (!focusVisible || focusId === null || focusState !== gameState || gameState === 'photo') return;
    const t = focusTargets().find(t => t.id === focusId);
    if (!t) return;
    push();
    noFill();
    stroke(...UI.bg);
    strokeWeight(6);
    rect(t.x - 1, t.y - 1, t.w + 2, t.h + 2, 10);
    stroke(...UI.brass.map(v => min(255, v * 1.2)));
    strokeWeight(3);
    rect(t.x - 2, t.y - 2, t.w + 4, t.h + 4, 11);
    pop();
}

// === INTRO VIDEO HANDLING ===
// Start button -> intro video -> title menu. Runs as soon as this script loads, without
// waiting for p5, so the buttons work however slowly everything else arrives.
const INTRO_STALL_MS = 4000; // Longest the video may go without advancing
let introDone = false;

function setupIntroVideoHandling() {
    const startButton = document.getElementById('tapToStart');
    const overlay = document.getElementById('videoIntro');
    const video = document.getElementById('introVideo');
    const skipButton = document.getElementById('skipIntro');

    let started = false;
    let watchdog = null;
    let lastTime = 0;

    // The only way out: end, skip, error, refused playback and stall all come here
    function finishIntro(reason) {
        if (introDone) return;
        introDone = true;
        console.log('Intro finished:', reason);
        clearTimeout(watchdog);
        video.pause(); // Silent before the title screen can start menu music
        window.removeEventListener('keydown', onKey, true);

        const skip = skipButton.getBoundingClientRect(); // Measured while it is still there
        startButton.hidden = true;
        overlay.inert = true; // Gives up focus and input at once, while it fades
        overlay.classList.add('leaving');
        setTimeout(() => {
            overlay.hidden = true;
            // Drop the download too: a stalled one holds back the page's load event, which p5 waits for
            video.removeAttribute('src');
            video.load();
        }, reducedMotion.matches ? 0 : 350);

        fadeAlpha = 255;
        gameState = 'titleScreen';
        // Another tap on Skip goes through to the title
        const box = document.getElementById('game-container').getBoundingClientRect();
        guardRepeats({ x: skip.left + skip.width / 2 - box.left, y: skip.top + skip.height / 2 - box.top, reach: skip.width / 2 + 10 }, REPEAT_LIMIT_MS);
        focusCanvas();
        showAppNotices();
        startApp();
    }

    function watchForStall() {
        clearTimeout(watchdog);
        watchdog = setTimeout(() => finishIntro('stalled'), INTRO_STALL_MS);
    }

    function startIntro() {
        if (started) return;
        started = true;
        resumeAudio();
        startButton.hidden = true;
        overlay.hidden = false;
        skipButton.focus();
        watchForStall();

        // Called directly in the click, which is what lets it play with sound
        video.muted = !audioSettings.musicEnabled;
        video.play().catch(error => {
            if (introDone) return;
            if (error.name !== 'NotAllowedError' || video.muted) return finishIntro(error.name);
            video.muted = true;
            video.play().catch(e => finishIntro(e.name));
        });
    }

    function onKey(e) {
        if (e.repeat) { // Holding Enter on Start must not also press Skip
            e.preventDefault();
        } else if (started && e.key === 'Escape') {
            e.preventDefault();
            finishIntro('skipped');
        } else if (document.activeElement === document.body && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            if (started) finishIntro('skipped');
            else startIntro();
        }
    }

    startButton.addEventListener('click', startIntro);
    skipButton.addEventListener('click', () => finishIntro('skipped'));
    window.addEventListener('keydown', onKey, true);
    video.addEventListener('playing', () => overlay.classList.remove('waiting'));
    video.addEventListener('waiting', () => overlay.classList.add('waiting'));
    video.addEventListener('timeupdate', () => {
        if (introDone || video.currentTime <= lastTime) return;
        lastTime = video.currentTime;
        watchForStall();
    });
    video.addEventListener('ended', () => finishIntro('ended'));
    video.addEventListener('error', () => {
        if (started) finishIntro('error');
    });
    startButton.focus();
}

function focusCanvas() {
    const canvas = document.querySelector('#game-container canvas');
    if (canvas) canvas.focus();
}

setupIntroVideoHandling();

// === WINDOW RESIZE ===
function windowResized() {
    syncViewport();
}
