/**
 * Pricing Rules and Augment Data for Motherboard
 */
export const RULES = {
  "items": {
    "shards": {
      "die": "d6",
      "entries": [
        { "name": "Gear", "price": 1 },
        { "name": "Coil", "price": 2 },
        { "name": "Wire", "price": 3 },
        { "name": "Trigger", "price": 4 },
        { "name": "Lens", "price": 5 },
        { "name": "Crystal", "price": 6 }
      ]
    },
    "metals": {
      "die": "d8",
      "entries": [
        { "name": "Aluminum", "price": "1-2" },
        { "name": "Copper", "price": "3-4" },
        { "name": "Cobalt", "price": 5 },
        { "name": "Silver", "price": 6 },
        { "name": "Platinum", "price": 7 },
        { "name": "Gold", "price": 8 }
      ]
    },
    "components": {
      "die": "d10",
      "entries": [
        { "name": "Fuse", "price": "1-2" },
        { "name": "Circuit", "price": "3-5" },
        { "name": "Disc", "price": "6-7" },
        { "name": "Relay", "price": 8 },
        { "name": "Capacitor", "price": 9 },
        { "name": "Battery", "price": 10 }
      ]
    }
  },
  "special": {
    "relic": {
      "price": 20
    }
  },
  "augments": [
    {
      "name": "Force",
      "effect": "+1 damage",
      "tier": 1,
      "slots_cost": 1,
      "max": 2,
      "materials": { "Gear": 3, "Lens": 2, "Aluminum": 4, "Capacitor": 1 }
    },
    {
      "name": "Guard",
      "effect": "+1 Armor Score",
      "tier": 1,
      "slots_cost": 1,
      "max": 2,
      "materials": { "Wire": 3, "Silver": 2, "Platinum": 2, "Fuse": 3 }
    },
    {
      "name": "Converge",
      "effect": "+1 to attack rolls",
      "tier": 1,
      "slots_cost": 1,
      "max": 2,
      "materials": { "Coil": 4, "Crystal": 2, "Gold": 5, "Disc": 3 }
    },
    {
      "name": "Amplify",
      "effect": "On a successful attack, roll an additional damage die and drop the lowest result.",
      "tier": 1,
      "slots_cost": 1,
      "max": 1,
      "materials": { "Crystal": 4, "Cobalt": 4, "Copper": 4, "Capacitor": 4 }
    },
    {
      "name": "Scope",
      "effect": "Increase range by one step (Melee to Very Close, Close to Far, etc.).",
      "tier": 1,
      "slots_cost": 1,
      "max": 2,
      "materials": { "Lens": 5, "Silver": 3, "Circuit": 2, "Relay": 2 }
    },
    {
      "name": "Deny",
      "effect": "+2 Armor Score",
      "tier": 1,
      "slots_cost": 1,
      "max": 1,
      "materials": { "Coil": 6, "Wire": 3, "Copper": 2, "Battery": 4 }
    },
    {
      "name": "Target",
      "effect": "+2 to attack rolls",
      "tier": 1,
      "slots_cost": 1,
      "max": 1,
      "materials": { "Wire": 10, "Gold": 7, "Fuse": 5, "Circuit": 5, "Battery": 2 }
    },
    {
      "name": "Split",
      "effect": "When you make an attack, mark a Stress to target another creature within range.",
      "tier": 1,
      "slots_cost": 1,
      "max": 1,
      "materials": { "Gear": 12, "Lens": 5, "Aluminum": 15, "Relay": 9 }
    },
    {
      "name": "Fix",
      "effect": "When you deal Severe damage, clear a Hit Point.",
      "tier": 1,
      "slots_cost": 2,
      "max":1,
      "materials": { "Coil": 6, "Wire": 4, "Crystal": 1, "Cobalt": 5, "Silver": 5, "Relay": 7, "Battery": 2 }
    },
    {
      "name": "Scare",
      "effect": "When you critically succeed on an attack, the target must mark a Stress.",
      "tier": 1,
      "slots_cost": 1,
      "max": 2,
      "materials": { "Trigger": 6, "Copper": 8, "Aluminum": 9, "Disc": 10 }
    },
    {
      "name": "Sear",
      "effect": "+2 damage",
      "tier": 2,
      "slots_cost": 1,
      "max": 2,
      "materials": { "Trigger": 11, "Platinum": 11, "Circuit": 11, "Disc": 7 }
    },
    {
      "name": "Absorb",
      "effect": "You can mark an additional Armor Slot against incoming damage.",
      "tier": 2,
      "slots_cost": 1,
      "max": 1,
      "materials": { "Gear": 26, "Gold": 13, "Relay": 15, "Battery": 8 }
    },
    {
      "name": "Kick",
      "effect": "On a successful attack, you can mark 2 Stress to force the target to mark an additional Hit Point.",
      "tier": 2,
      "slots_cost": 1,
      "max": 1,
      "materials": { "Trigger": 33, "Crystal": 13, "Cobalt": 23, "Disc": 16 }
    },
    {
      "name": "Block",
      "effect": "+3 Armor Score; −1 Evasion",
      "tier": 3,
      "slots_cost": 1,
      "max": 1,
      "materials": { "Crystal": 27, "Aluminum": 67, "Relay": 33, "Capacitor": 4, "Battery": 5 }
    },
    {
      "name": "Zip",
      "effect": "Move up to Far range as part of an attack.",
      "tier": 3,
      "slots_cost": 1,
      "max": 1,
      "materials": { "Coil": 37, "Silver": 43, "Fuse": 67, "Capacitor": 12 }
    },
    {
      "name": "Bury",
      "effect": "+3 damage",
      "tier": 3,
      "slots_cost": 1,
      "max": 2,
      "materials": { "Trigger": 28, "Circuit": 28, "Relay": 28, "Relic": 1 }
    },
    {
      "name": "Follow",
      "effect": "Mark 2 Stress to reroll your attack.",
      "tier": 4,
      "slots_cost": 1,
      "max": 1,
      "materials": { "Gear": 75, "Lens": 67, "Copper": 30, "Circuit": 33 }
    },
    {
      "name": "Override",
      "effect": "Attack rolls have advantage.",
      "tier": 4,
      "slots_cost": 1,
      "max": 1,
      "materials": { "Wire": 63, "Gold": 71, "Disc": 58, "Relic": 5 }
    }
  ],
"armor_augments": [
    {
      "name": "Reinforce",
      "tier": 1,
      "slots_cost": 1,
      "max": 2,
      "effect": "Increase your Armor Score by +1.",
      "materials": { "Wire": 5, "Silver": 4, "Platinum": 4, "Fuse": 5 }
    },
    {
      "name": "Padding",
      "tier": 1,
      "slots_cost": 1,
      "max": 1,
      "effect": "Increase your damage thresholds by +1.",
      "materials": { "Coil": 4, "Crystal": 2, "Gold": 3, "Disc": 2 }
    },
    {
      "name": "Quiet",
      "tier": 1,
      "slots_cost": 1,
      "max": 1,
      "effect": "You have Advantage on rolls to move silently.",
      "materials": { "Lens": 5, "Silver": 3, "Circuit": 2, "Relay": 2 }
    },
    {
      "name": "Channel",
      "tier": 1,
      "slots_cost": 1,
      "max": 2,
      "effect": "Add +1 to your Spellcast Rolls.",
      "materials": { "Crystal": 4, "Cobalt": 4, "Copper": 4, "Capacitor": 4 }
    },
    {
      "name": "Hydraulics",
      "tier": 1,
      "slots_cost": 1,
      "max": 1,
      "effect": "You have Advantage on rolls made to jump or leap.",
      "materials": { "Gear": 4, "Aluminum": 3, "Trigger": 2, "Capacitor": 2 }
    },
    {
      "name": "Emergency Vent",
      "tier": 1,
      "slots_cost": 1,
      "max": 1,
      "effect": "When you take Severe damage, clear 1 Stress.",
      "materials": { "Gear": 3, "Coil": 3, "Relay": 2 }
    },
    {
      "name": "Hydro-Cycler",
      "tier": 1,
      "slots_cost": 1,
      "max": 1,
      "effect": "You can breathe and move naturally underwater.",
      "materials": { "Lens": 4, "Wire": 5, "Aluminum": 3, "Circuit": 2 }
    },
    {
      "name": "Damping Field",
      "tier": 2,
      "slots_cost": 2,
      "max": 1,
      "effect": "You reduce incoming Tech damage by your Armor Score before applying it to your damage thresholds.",
      "materials": { "Crystal": 27, "Relay": 33, "Aluminum": 15, "Battery": 8 }
    },
    {
      "name": "Backup Loop",
      "tier": 2,
      "slots_cost": 2,
      "max": 1,
      "effect": "Before you mark your last Armor Slot, roll a d6. On a result of 6, reduce the severity by one threshold without marking an Armor Slot.",
      "materials": { "Gear": 25, "Gold": 12, "Fuse": 15, "Disc": 6 }
    },
    {
      "name": "Emergency Shielding",
      "tier": 2,
      "slots_cost": 2,
      "max": 1,
      "effect": "When you mark your last Armor Slot, increase your damage thresholds by +2 until you clear at least 1 Armor Slot.",
      "materials": { "Aluminum": 30, "Copper": 20, "Circuit": 15, "Capacitor": 5 }
    },
    {
      "name": "Optical Camo",
      "tier": 2,
      "slots_cost": 2,
      "max": 1,
      "effect": "When you are targeted for an attack, you can mark an Armor Slot to give the attack roll against you disadvantage.",
      "materials": { "Trigger": 33, "Crystal": 13, "Cobalt": 23, "Disc": 16 }
    },
    {
      "name": "Core Capacitor",
      "tier": 2,
      "slots_cost": 2,
      "max": 1,
      "effect": "When you would spend a Hope, you can mark an Armor Slot instead.",
      "materials": { "Coil": 28, "Silver": 15, "Relay": 18, "Battery": 1 }
    },
    {
      "name": "Gilded Matrix",
      "tier": 3,
      "slots_cost": 2,
      "max": 1,
      "effect": "You gain +1 to Presence.",
      "materials": { "Gold": 15, "Platinum": 15, "Crystal": 10, "Relic": 1 }
    },
    {
      "name": "Last Stand Protocol",
      "tier": 3,
      "slots_cost": 2,
      "max": 1,
      "effect": "Once per short rest, when you would mark your last Hit Point, you can instead mark a Stress.",
      "materials": { "Crystal": 35, "Cobalt": 40, "Capacitor": 25, "Relic": 1 }
    },
    {
      "name": "Razor Guard",
      "tier": 3,
      "slots_cost": 2,
      "max": 1,
      "effect": "On a successful attack against a target within Melee range, add a d4 to the damage roll.",
      "materials": { "Trigger": 28, "Circuit": 30, "Relay": 20, "Relic": 1 }
    },
    {
      "name": "High-Density Plating",
      "tier": 3,
      "slots_cost": 2,
      "max": 1,
      "effect": "Increase your damage thresholds by +4. Each time you mark an Armor Slot, you must mark a Stress.",
      "materials": { "Aluminum": 45, "Fuse": 35, "Copper": 30, "Relic": 1 }
    },
    {
      "name": "Phase-Shifted Alloy",
      "tier": 3,
      "slots_cost": 2,
      "max": 1,
      "effect": "Increase your Armor Score by +2. You can't mark an Armor Slot to reduce Tech damage.",
      "materials": { "Coil": 40, "Silver": 35, "Wire": 30, "Relic": 1 }
    },
    {
      "name": "Timeslow Processor",
      "tier": 4,
      "slots_cost": 2,
      "max": 1,
      "effect": "Mark an Armor Slot to roll a d4 and add its result as a bonus to your Evasion against an incoming attack.",
      "materials": { "Circuit": 50, "Gold": 40, "Wire": 35, "Relic": 2 }
    },
    {
      "name": "Reactor Core",
      "tier": 4,
      "slots_cost": 2,
      "max": 1,
      "effect": "When an adversary attacks you within Melee range, they mark a Stress.",
      "materials": { "Trigger": 55, "Cobalt": 60, "Capacitor": 40, "Relic": 2 }
    },
    {
      "name": "Fortified Frame",
      "tier": 4,
      "slots_cost": 2,
      "max": 1,
      "effect": "When you mark an Armor Slot, you reduce the severity of an attack by two thresholds instead of one.",
      "materials": { "Aluminum": 70, "Fuse": 50, "Copper": 45, "Relic": 2 }
    },
    {
      "name": "Lie Detector",
      "tier": 4,
      "slots_cost": 2,
      "max": 1,
      "effect": "This armor glows when another creature within Close range tells a lie.",
      "materials": { "Lens": 40, "Crystal": 30, "Silver": 35, "Relic": 1 }
    },
    {
      "name": "Heavy Plating",
      "tier": 4,
      "slots_cost": 2,
      "max": 1,
      "effect": "Increase your Armor Score by +2. While wearing this, you take a -1 penalty to Evasion. When you use an Armor Slot to mitigate damage, you may spend 1 Hope to reduce the damage by an additional 1d6.",
      "materials": { "Steel": 80, "Gear": 60, "Relay": 50, "Relic": 2 }
    }
  ]
};