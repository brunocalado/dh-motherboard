/**
 * DH Motherboard - Main Entry Point
 * Foundry VTT V13
 */

import { MotherboardApp } from "./app.js";
import { ScrapSystem } from "./scrap.js";
import { AugmentApp } from "./augment_app.js";

Hooks.once("init", () => {
    console.log("DH Motherboard | Initializing module");

    // 1. Market Prices
    game.settings.register("dh-motherboard", "marketPrices", {
        name: "Market Prices",
        scope: "world",
        config: false,
        type: Object,
        default: {}
    });

    // 2. Global Availability
    game.settings.register("dh-motherboard", "availabilityData", {
        name: "Availability Data",
        scope: "world",
        config: false,
        type: Object,
        default: {}
    });
    
    // 3. Sale Data
    game.settings.register("dh-motherboard", "saleData", {
        name: "Sale Data",
        scope: "world",
        config: false,
        type: Object,
        default: {}
    });

    // 4. Profit Margin
    game.settings.register("dh-motherboard", "profitMargin", {
        name: "Profit Margin",
        scope: "world",
        config: false,
        type: Number,
        default: 25
    });
    
    // 5. Sale Percentage
    game.settings.register("dh-motherboard", "salePercentage", {
        name: "Sale Percentage",
        scope: "world",
        config: false,
        type: Number,
        default: 10
    });

    // 6. Shop Locked State
    game.settings.register("dh-motherboard", "shopLocked", {
        name: "Shop Locked",
        scope: "world",
        config: false,
        type: Boolean,
        default: false
    });

    // --- BROADCAST SETTING ---
    game.settings.register("dh-motherboard", "openStoreRequest", {
        scope: "world",
        config: false,
        type: Object,
        default: { target: "none", time: 0 },
        onChange: _handleOpenStoreRequest
    });

    // API EXPORT
    const api = {
        Open: () => handleOpenRequest(),
        ScrapReward: () => ScrapSystem.remnantLootGenerator(),
        ScrapLoot: () => ScrapSystem.remnantLootGenerator(), // Alias added per request
        Augments: () => handleAugmentRequest(),
        ScrapShop: () => handleScrapShopRequest() // NEW: Added Scrap Shop Logic
    };

    function handleOpenRequest() {
        const tokens = canvas.tokens.controlled;

        if (tokens.length === 0) {
            if (game.user.isGM) {
                new MotherboardApp({ actor: null }).render(true);
                return;
            }
            const actor = game.user.character;
            if (actor) {
                new MotherboardApp({ actor: actor }).render(true);
                return;
            }
            ui.notifications.warn("DH Motherboard: Please select a token or assign a character.");
            return;
        }

        const token = tokens[0];
        const actor = token.actor;

        if (!actor) {
            ui.notifications.warn(`DH Motherboard: The token '${token.name}' has no linked Actor.`);
            return;
        }

        new MotherboardApp({ actor: actor }).render(true);
    }

    function handleAugmentRequest() {
        const tokens = canvas.tokens.controlled;
        let actor = null;

        if (tokens.length > 0) {
            actor = tokens[0].actor;
        } else {
            actor = game.user.character;
        }

        if (!actor && !game.user.isGM) {
            ui.notifications.warn("DH Motherboard: Please select a token to view Augment requirements.");
            return;
        }

        new AugmentApp({ actor: actor }).render(true);
    }

    /**
     * Handles the generation of the Scrap Shop Journal
     * Logic updated: Roll XdY for EACH item type.
     */
    async function handleScrapShopRequest() {
        if (!game.user.isGM) {
            ui.notifications.warn("DH Motherboard: Only the GM can generate a Scrap Shop.");
            return;
        }

        const FOLDER_NAME = "Scrap Shop";

        // Definition of categories and their specific dice
        const itemCategories = {
            shards: {
                label: "Shards",
                die: '1d10',
                items: ["Gear", "Coil", "Wire", "Trigger", "Lens", "Crystal"]
            },
            metals: {
                label: "Metals",
                die: '1d8',
                items: ["Aluminum", "Copper", "Cobalt", "Silver", "Platinum", "Gold"]
            },
            components: {
                label: "Components",
                die: '1d6',
                items: ["Fuse", "Circuit", "Disc", "Relay", "Capacitor", "Battery"]
            }
        };

        // --- PRELOAD COMPENDIUM IMAGES ---
        const packId = "dh-motherboard.motherboard-items";
        const pack = game.packs.get(packId);
        let compendiumIndex = [];
        
        if (pack) {
            compendiumIndex = await pack.getIndex({ fields: ["img", "name"] });
        } else {
            console.warn("DH Motherboard | Compendium not found for Scrap Shop icons.");
        }

        // Helper to get image from compendium index
        const getItemImage = (name) => {
            const entry = compendiumIndex.find(i => i.name.toLowerCase() === name.toLowerCase());
            return entry ? entry.img : "icons/svg/item-bag.svg";
        };

        const getOrCreateFolder = async (folderName, type) => {
            let folder = game.folders.find(f => f.name === folderName && f.type === type);
            if (!folder) {
                try {
                    folder = await Folder.create({ name: folderName, type: type, parent: null });
                    ui.notifications.info(`Folder "${folderName}" created.`);
                } catch (err) {
                    ui.notifications.error(`Could not create folder "${folderName}".`);
                    console.error("Folder creation failed:", err);
                    return null;
                }
            }
            return folder;
        };

        // NEW LOGIC: Iterate items and roll for each
        const processCategory = async (categoryConfig) => {
            const itemCounts = {};
            let totalItems = 0;

            for (const item of categoryConfig.items) {
                // Roll the specific die for this specific item
                const roll = await new Roll(categoryConfig.die).evaluate();
                const qty = roll.total;
                
                if (qty > 0) {
                    itemCounts[item] = qty;
                    totalItems += qty;
                }
            }

            // Header styling fixed for dark mode
            let categoryHtml = `<h2 style="border-bottom: 2px solid #C9A060; color: #C9A060; margin-top: 20px; font-family: 'Aleo', serif; text-transform: uppercase; font-size: 1.4em;">${categoryConfig.label} <span style="font-size:0.6em; color:#888; font-family: sans-serif; text-transform: none;">(Total Stock: ${totalItems})</span></h2>`;
            
            if (Object.keys(itemCounts).length > 0) {
                categoryHtml += `<div style="display: flex; flex-direction: column; gap: 6px;">`;
                
                // Sort items alphabetically
                const sortedItems = Object.entries(itemCounts).sort((a, b) => a[0].localeCompare(b[0]));

                for (const [item, count] of sortedItems) {
                    const icon = getItemImage(item);
                    
                    // Row styling: Dark background, light text, slight shadow
                    categoryHtml += `
                    <div style="display: flex; align-items: center; background: #2a2a2a; padding: 8px; border-radius: 4px; border: 1px solid #444; box-shadow: 0 1px 3px rgba(0,0,0,0.3);">
                        <img src="${icon}" width="32" height="32" style="border:none; margin-right: 12px; background: #000; border-radius: 4px; flex: 0 0 32px;">
                        <span style="font-weight: bold; font-size: 1.1em; flex: 1; color: #f0f0f0; font-family: 'Lato', sans-serif;">${item}</span>
                        <span style="font-weight: bold; background: #1a381b; color: #a0c960; padding: 4px 12px; border-radius: 4px; border: 1px solid #2c5e2e; font-size: 1.1em;">x${count}</span>
                    </div>`;
                }
                categoryHtml += `</div>`;
            } else {
                categoryHtml += "<p style='font-style: italic; color: #888; padding: 10px; background: #222; border-radius: 4px; text-align: center;'>None available.</p>";
            }
            return categoryHtml;
        };

        // Main Container Styling - Enforce Dark Mode
        let htmlContent = `<div style="font-family: 'Segoe UI', sans-serif; padding: 20px; background-color: #191919; color: #f0f0f0; min-height: 400px; border: 1px solid #333; border-radius: 8px;">`;
        htmlContent += `<h1 style="text-align: center; color: #C9A060; border-bottom: 2px solid #C9A060; padding-bottom: 10px; font-family: 'Aleo', serif; text-transform: uppercase; margin-bottom: 20px;">Items Available</h1>`;
        
        htmlContent += await processCategory(itemCategories.shards);
        htmlContent += await processCategory(itemCategories.metals);
        htmlContent += await processCategory(itemCategories.components);
        htmlContent += `</div>`;

        try {
            const folder = await getOrCreateFolder(FOLDER_NAME, "JournalEntry");
            if (!folder) return;

            const journalName = `Shop Inventory - ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`;
            const journal = await JournalEntry.create({
                name: journalName,
                folder: folder.id,
                pages: [{
                    name: "Available Stock",
                    type: "text",
                    text: {
                        content: htmlContent,
                        format: CONST.JOURNAL_ENTRY_PAGE_FORMATS.HTML
                    }
                }]
            });

            ui.notifications.info(`Scrap Shop Created: ${journalName}`);
            journal.sheet.render(true);

        } catch (err) {
            ui.notifications.error("Failed to create Journal Entry. See console (F12) for details.");
            console.error("Error creating shop journal:", err);
        }
    }

    const module = game.modules.get("dh-motherboard");
    if (module) {
        module.api = api;
    }
    
    globalThis.Motherboard = api;
});

/**
 * SETTING CALLBACK (Broadcast)
 */
function _handleOpenStoreRequest(value) {
    if (!value || !value.target) return;

    const targetUser = value.target;
    const currentUser = game.user.id;

    if (targetUser === "all" || targetUser === currentUser) {
        console.log("DH Motherboard | Received Open Request via Settings");

        let actor = game.user.character;
        
        if (!actor) {
            const tokens = canvas.tokens.controlled;
            if (tokens.length > 0) actor = tokens[0].actor;
        }

        if (!actor) {
            actor = game.actors.find(a => a.isOwner && a.hasPlayerOwner);
        }

        if (!actor && !game.user.isGM) {
             actor = game.actors.find(a => a.testUserPermission(game.user, "OWNER"));
        }

        if (actor || game.user.isGM) {
            new MotherboardApp({ actor: actor }).render(true, { focus: true });
            
            if (game.user.id !== value.senderId) {
                ui.notifications.info("The Merchant beckons you...");
            }
        } else {
             ui.notifications.warn("The Merchant calls, but you have no Active Character!");
        }
    }
}

/**
 * DAGGERHEART SPECIFIC MENU HOOK
 */
Hooks.on("renderDaggerheartMenu", (app, element, data) => {
    
    const createButton = (iconClass, text, onClick) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.innerHTML = `<i class="${iconClass}"></i> ${text}`;
        btn.classList.add("dh-motherboard-menu-btn");
        btn.onclick = onClick;
        btn.style.width = "100%";
        btn.style.display = "flex";
        btn.style.justifyContent = "center";
        btn.style.alignItems = "center";
        btn.style.gap = "5px";
        btn.style.marginBottom = "5px"; 
        return btn;
    };

    // 1. Store Button
    const btnStore = createButton("fa-solid fa-microchip", "Open Store", () => {
        if (globalThis.Motherboard) globalThis.Motherboard.Open();
        else ui.notifications.warn("Motherboard API not available.");
    });

    // 2. Scrap Reward Button
    const btnScrap = createButton("fa-solid fa-recycle", "Scrap Loot", () => {
        if (globalThis.Motherboard) globalThis.Motherboard.ScrapLoot(); // Calls new alias
        else ui.notifications.warn("Motherboard API not available.");
    });

    // 3. Scrap Shop Button
    const btnShop = createButton("fa-solid fa-scroll", "Scrap Shop", () => {
         if (globalThis.Motherboard) globalThis.Motherboard.ScrapShop();
         else ui.notifications.warn("Motherboard API not available.");
    });

    const fieldset = element.querySelector("fieldset");
    
    if (fieldset) {
        const newFieldset = document.createElement("fieldset");
        const legend = document.createElement("legend");
        legend.innerText = "Motherboard";
        
        newFieldset.appendChild(legend);
        newFieldset.appendChild(btnStore);
        newFieldset.appendChild(btnScrap);
        newFieldset.appendChild(btnShop);
        
        fieldset.after(newFieldset);
    } else {
        element.appendChild(btnStore);
        element.appendChild(btnScrap);
        element.appendChild(btnShop);
    }
});