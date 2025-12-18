# DH Motherboard

A comprehensive economy and crafting module designed for Daggerheart in Foundry VTT (V13).

## Features

### 🛒 The Motherboard (Merchant)
* **Trading System:** Buy and sell crafting materials (Shards, Metals, Components).
* **Dynamic Economy:** GM-configurable profit margins, base prices, and sale discounts.
* **GM Controls:** Randomize stock, toggle item availability, broadcast store to players, and **Lock/Unlock** the shop to prevent player transactions during maintenance.
* **Live Updates:** Real-time balance calculation.

### 🛠️ The Workshop (Crafting)
* **Augment Browser:** Craft **Weapon** and **Armor** augments.
* **Smart Tracking:** Visual indicators for material requirements and owned quantities.
* **One-Click Crafting:** Automatically consumes materials and adds the item to the actor.

### ♻️ Scrap Scavenger (Loot)
* **Loot Generator:** Rapidly generate materials based on combat difficulty. Saves your last used settings.
* **Relic Hunt:** Configurable chance to discover rare Relics.
* **Auto-Stacking:** Automatically consolidates duplicate loot items on the actor.

### 📜 Scrap Shop (GM Tool)
* **Inventory Generator:** Generates a "Shop Inventory" Journal Entry with a randomized list of items available for the session, useful for posting public stock boards.

## Usage

### UI Access
Buttons are automatically injected into the **Daggerheart Actor Menu** (Three dots on the character sheet) for easy access:
* **Open Store**
* **Scrap Loot**
* **Scrap Shop** (GM Only)

### API & Macros
You can use the following commands in a script macro or the browser console:

| Command | Description |
| :--- | :--- |
| `Motherboard.Open()` | Opens the Motherboard Store for the selected token or assigned character. |
| `Motherboard.Augments()` | Opens the Workshop (Crafting) window. |
| `Motherboard.ScrapLoot()` | Opens the Loot Generator dialog. |
| `Motherboard.ScrapShop()` | (GM Only) Generates a Journal Entry with randomized shop stock. |

### GM Configuration
Access **"Motherboard Config"** via the button inside the Motherboard App (GM view) to adjust global profit margins and sale percentages.

# ⚖️ Credits and License

* **Code License:** MIT License.

* **Assets:** AI Audio and images provided are [CC0 1.0 Universal Public Domain](https://creativecommons.org/publicdomain/zero/1.0/).

**Disclaimer:** This module is an independent creation and is not affiliated with Darrington Press.