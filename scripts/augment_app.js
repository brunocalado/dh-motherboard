/**
 * DH Motherboard - Augment Weapon & Armor App
 */

import { RULES } from "./rules.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class AugmentApp extends HandlebarsApplicationMixin(ApplicationV2) {
    
    constructor(options) {
        super(options);
        this.actor = options.actor || null;
        this.currentTab = "weapons"; // Default tab
        
        if (this.actor) {
            this._onActorUpdate = (document, changes, options, userId) => {
                if (document.id === this.actor.id) this.render();
            };
            
            this._onItemUpdate = (item) => {
                if (item.parent?.id === this.actor.id) this.render();
            };

            Hooks.on("updateActor", this._onActorUpdate);
            Hooks.on("createItem", this._onItemUpdate);
            Hooks.on("updateItem", this._onItemUpdate);
            Hooks.on("deleteItem", this._onItemUpdate);
        }

        // Listener for Settings Update (Lock State)
        this._onSettingUpdate = (setting, change, options, userId) => {
            if (setting.key === "dh-motherboard.shopLocked") {
                this.render();
            }
        };
        Hooks.on("updateSetting", this._onSettingUpdate);
    }

    /** @override */
    async close(options) {
        if (this.actor) {
            Hooks.off("updateActor", this._onActorUpdate);
            Hooks.off("createItem", this._onItemUpdate);
            Hooks.off("updateItem", this._onItemUpdate);
            Hooks.off("deleteItem", this._onItemUpdate);
        }
        Hooks.off("updateSetting", this._onSettingUpdate);
        return super.close(options);
    }

    static DEFAULT_OPTIONS = {
        tag: "div",
        id: "dh-motherboard-augments",
        classes: ["dh-motherboard", "dh-augments-window"],
        window: { 
            title: "Workshop: Augments", 
            icon: "fa-solid fa-screwdriver-wrench",
            resizable: true 
        },
        position: { width: 950, height: 750 },
        actions: {
            openCompendiumItem: AugmentApp.onOpenCompendiumItem,
            buyAugment: AugmentApp.onBuyAugment,
            changeTab: AugmentApp.onChangeTab,
            openStore: AugmentApp.onOpenStore,
            
            // NEW: Toggle Lock
            toggleLock: AugmentApp.onToggleLock
        }
    };

    static PARTS = {
        main: {
            template: "modules/dh-motherboard/templates/augments.hbs",
        }
    };

    /* --- NAVIGATION --- */
    static async onOpenStore(event, target) {
        const { MotherboardApp } = await import("./app.js");
        if (this.actor) {
            new MotherboardApp({ actor: this.actor }).render(true);
            this.close();
        } else {
             new MotherboardApp({ actor: null }).render(true);
             this.close();
        }
    }

    /* --- LOCK ACTION --- */
    static async onToggleLock(event, target) {
        if (!game.user.isGM) return;
        const current = game.settings.get("dh-motherboard", "shopLocked");
        const newState = !current;
        await game.settings.set("dh-motherboard", "shopLocked", newState);
        
        if (newState) ui.notifications.warn("Workshop Locked for players.");
        else ui.notifications.info("Workshop Unlocked for players.");
    }

    static onChangeTab(event, target) {
        const newTab = target.dataset.tab;
        if (newTab && newTab !== this.currentTab) {
            this.currentTab = newTab;
            this.render();
        }
    }

    async _prepareContext(options) {
        const pack = game.packs.get("dh-motherboard.motherboard-items");
        if (!pack) {
            ui.notifications.error("Motherboard Compendium not found.");
            return { augments: [] };
        }
        
        const index = await pack.getIndex({ fields: ["img"] });
        
        const inventory = {};
        if (this.actor) {
            this.actor.items.forEach(item => {
                const qty = item.system.quantity || 0;
                if (qty > 0) {
                    const key = item.name.toLowerCase();
                    inventory[key] = (inventory[key] || 0) + qty;
                }
            });
        }

        // Check Lock State
        const isGM = game.user.isGM;
        const isShopLocked = game.settings.get("dh-motherboard", "shopLocked");
        // Disable crafting if locked and not GM
        const craftingDisabled = isShopLocked && !isGM;

        const augmentsList = [];
        
        let prefix = "WA: ";
        let rulesArray = RULES.augments;

        if (this.currentTab === "armor") {
            prefix = "AA: ";
            rulesArray = RULES.armor_augments;
        }

        const augmentItems = index.filter(i => i.name.startsWith(prefix));

        for (const entry of augmentItems) {
            const cleanName = entry.name.replace(prefix, "").trim();
            const rule = rulesArray.find(r => r.name.toLowerCase() === cleanName.toLowerCase());
            
            if (rule) {
                const materials = [];
                let canCraft = true;

                for (const [matName, reqQty] of Object.entries(rule.materials)) {
                    const ownedQty = inventory[matName.toLowerCase()] || 0;
                    const hasEnough = ownedQty >= reqQty;
                    if (!hasEnough) canCraft = false;

                    materials.push({
                        name: matName,
                        req: reqQty,
                        owned: ownedQty,
                        hasEnough: hasEnough
                    });
                }

                // Force disable if system locked
                if (craftingDisabled) canCraft = false;

                // NEW: Logic for Owned Count and Max Limit Check
                const ownedCount = inventory[entry.name.toLowerCase()] || 0;
                const hasAugment = ownedCount > 0;
                
                let isOverLimit = false;
                if (rule.max && ownedCount > rule.max) {
                    isOverLimit = true;
                }

                augmentsList.push({
                    id: entry._id,
                    name: cleanName,
                    fullName: entry.name,
                    img: entry.img,
                    tier: rule.tier || 1,
                    slots: rule.slots_cost || 0,
                    max: rule.max || 0,
                    effect: rule.effect,
                    materials: materials,
                    canCraft: canCraft,
                    hasAugment: hasAugment,
                    ownedCount: ownedCount, // Passed to template
                    isOverLimit: isOverLimit, // Passed to template for styling
                    isLocked: craftingDisabled 
                });
            }
        }

        augmentsList.sort((a, b) => {
            if (a.tier !== b.tier) return a.tier - b.tier;
            return a.name.localeCompare(b.name);
        });

        return {
            augments: augmentsList,
            actor: this.actor,
            hasActor: !!this.actor,
            currentTab: this.currentTab,
            isWeaponsTab: this.currentTab === "weapons",
            isArmorTab: this.currentTab === "armor",
            isGM: isGM,
            isShopLocked: isShopLocked,
            isMaintenance: isGM && !this.actor
        };
    }

    static async onOpenCompendiumItem(event, target) {
        const itemId = target.dataset.itemId;
        const pack = game.packs.get("dh-motherboard.motherboard-items");
        if (pack && itemId) {
            const doc = await pack.getDocument(itemId);
            doc.sheet.render(true);
        }
    }

    static async onBuyAugment(event, target) {
        event.preventDefault();
        const app = this; 
        
        // Security Check: Lock State
        const isShopLocked = game.settings.get("dh-motherboard", "shopLocked");
        if (isShopLocked && !game.user.isGM) {
            ui.notifications.warn("Workshop is currently locked by the GM.");
            return;
        }

        if (!app.actor) {
            ui.notifications.warn("No actor linked to perform this action.");
            return;
        }

        const augmentId = target.dataset.id;
        const augmentName = target.dataset.name; 
        
        let rule = RULES.augments.find(r => r.name.toLowerCase() === augmentName.toLowerCase());
        if (!rule) {
            rule = RULES.armor_augments.find(r => r.name.toLowerCase() === augmentName.toLowerCase());
        }

        if (!rule) {
            ui.notifications.error("Augment definition not found in rules.");
            return;
        }

        const updates = [];
        const deletions = [];
        const consumptionLog = [];

        for (const [matName, reqQty] of Object.entries(rule.materials)) {
            const matItems = app.actor.items.filter(i => i.name.toLowerCase() === matName.toLowerCase());
            const totalOwned = matItems.reduce((sum, i) => sum + (i.system.quantity || 0), 0);
            
            if (totalOwned < reqQty) {
                ui.notifications.error(`Not enough ${matName}. Required: ${reqQty}, Owned: ${totalOwned}.`);
                return;
            }

            let remainingToRemove = reqQty;
            
            for (const item of matItems) {
                if (remainingToRemove <= 0) break;
                
                const qty = item.system.quantity || 0;
                const take = Math.min(qty, remainingToRemove);
                
                if (take > 0) {
                    const newQty = qty - take;
                    if (newQty === 0) {
                        deletions.push(item.id);
                    } else {
                        updates.push({ _id: item.id, "system.quantity": newQty });
                    }
                    remainingToRemove -= take;
                }
            }
            
            const matIcon = matItems[0]?.img || "icons/svg/item-bag.svg";
            consumptionLog.push({ name: matName, qty: reqQty, img: matIcon });
        }

        const pack = game.packs.get("dh-motherboard.motherboard-items");
        const augmentDoc = await pack.getDocument(augmentId);
        if (!augmentDoc) {
            ui.notifications.error("Augment item not found in compendium.");
            return;
        }

        try {
            if (deletions.length > 0) await app.actor.deleteEmbeddedDocuments("Item", deletions);
            if (updates.length > 0) await app.actor.updateEmbeddedDocuments("Item", updates);

            const creationData = game.items.fromCompendium(augmentDoc);
            await Item.implementation.create(creationData, { parent: app.actor });

            foundry.audio.AudioHelper.play({src: "modules/dh-motherboard/assets/audio/craft.mp3", volume: 1.0}, true);

            await AugmentApp.sendCraftMessage(app.actor, augmentDoc, consumptionLog);

            ui.notifications.info(`${augmentName} crafted successfully!`);
            app.render();

        } catch (err) {
            console.error("Motherboard | Crafting Error:", err);
            ui.notifications.error("An error occurred during crafting.");
        }
    }

    static async sendCraftMessage(actor, augmentItem, materials) {
        let matList = "";
        materials.forEach(mat => {
            matList += `
            <li style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 2px; padding: 2px 0; border-bottom: 1px solid rgba(255,255,255,0.05);">
                <div style="display:flex; align-items:center;">
                    <img src="${mat.img}" width="20" height="20" style="border:none; margin-right:8px; opacity: 0.7;"/>
                    <span style="color: #ccc; font-size: 0.9em;">${mat.name}</span>
                </div>
                <span style="color: #c96060; font-weight:bold; font-size: 0.9em;">-${mat.qty}</span>
            </li>`;
        });

        const content = `
        <div class="chat-card" style="border: 2px solid #C9A060; border-radius: 8px; overflow: hidden; background: #191919;">
            <header class="card-header" style="background: #191919; padding: 8px; border-bottom: 2px solid #C9A060;">
                <h3 style="margin: 0; color: #C9A060; font-family: 'Aleo', serif; text-align: center; text-transform: uppercase;">
                    <i class="fa-solid fa-hammer"></i> WORKSHOP
                </h3>
            </header>
            <div class="card-content" style="padding: 15px; color: #ffffff; background: #191919;">
                <div style="text-align: center; margin-bottom: 15px;">
                    <img src="${augmentItem.img}" width="48" height="48" style="border: 1px solid #C9A060; border-radius: 4px; box-shadow: 0 0 10px rgba(201, 160, 96, 0.2);"/>
                    <div style="font-family: 'Aleo', serif; font-size: 1.2em; font-weight: bold; color: #fff; margin-top: 5px;">
                        ${augmentItem.name}
                    </div>
                    <div style="color: #a0c960; font-size: 0.9em; font-style: italic;">Successfully Crafted</div>
                </div>
                
                <div style="background: rgba(0,0,0,0.3); padding: 8px; border-radius: 4px;">
                    <span style="font-size: 0.8em; color: #888; text-transform: uppercase; letter-spacing: 1px;">Materials Consumed:</span>
                    <ul style="list-style: none; padding: 0; margin: 5px 0 0 0;">
                        ${matList}
                    </ul>
                </div>

                <div style="text-align: center; margin-top: 10px; font-size: 0.8em; color: #666; font-style: italic;">
                    Added to <strong>${actor.name}</strong>'s inventory
                </div>
            </div>
        </div>`;

        await ChatMessage.create({
            speaker: ChatMessage.getSpeaker({ actor: actor }),
            content: content,
            style: CONST.CHAT_MESSAGE_STYLES.OTHER
        });
    }
}