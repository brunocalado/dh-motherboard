/**
 * DH Motherboard - Application Logic
 * Uses ApplicationV2 + HandlebarsMixin
 */

import { RULES } from "./rules.js";
import { AugmentApp } from "./augment_app.js"; // Import normal aqui

const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;

/**
 * Configuration Window (Profit and Sale)
 */
class MotherboardConfig extends HandlebarsApplicationMixin(ApplicationV2) {
    static DEFAULT_OPTIONS = {
        tag: "form",
        id: "dh-motherboard-config",
        window: { title: "Motherboard Config", icon: "fa-solid fa-cog", resizable: false },
        position: { width: 400, height: "auto" },
        actions: {
            saveConfig: async function(event, target) {
                event.preventDefault();
                const formData = new FormData(target.closest("form"));
                const margin = parseInt(formData.get("profitMargin")) || 0;
                const sale = parseInt(formData.get("salePercentage")) || 0;
                
                await game.settings.set("dh-motherboard", "profitMargin", margin);
                await game.settings.set("dh-motherboard", "salePercentage", sale);
                this.close();
            }
        }
    };

    static PARTS = {
        form: {
            template: "modules/dh-motherboard/templates/config.hbs",
        }
    };

    async _prepareContext(options) {
        return {
            profitMargin: game.settings.get("dh-motherboard", "profitMargin"),
            salePercentage: game.settings.get("dh-motherboard", "salePercentage")
        };
    }
}

export class MotherboardApp extends HandlebarsApplicationMixin(ApplicationV2) {
    constructor(options) {
        super(options);
        // Actor pode ser nulo se aberto pelo GM sem token selecionado
        this.actor = options.actor || null; 
        this.catalog = this._buildCatalog();
        this._scrollPositions = new Map();

        // --- HOOKS ---
        if (this.actor) {
            this._onActorUpdate = (document, changes, options, userId) => {
                if (document.id === this.actor.id) {
                    if (foundry.utils.hasProperty(changes, "system")) this.render();
                }
            };

            this._onItemUpdate = (item) => {
                if (item.parent?.id === this.actor.id) this.render();
            };

            Hooks.on("updateActor", this._onActorUpdate);
            Hooks.on("createItem", this._onItemUpdate);
            Hooks.on("updateItem", this._onItemUpdate);
            Hooks.on("deleteItem", this._onItemUpdate);
        }

        this._onSettingUpdate = (setting, change, options, userId) => {
            // Renderiza se configurações relevantes mudarem
            if (setting.key.startsWith("dh-motherboard.") && !setting.key.includes("openStoreRequest")) {
                this.render();
            }
        };

        Hooks.on("updateSetting", this._onSettingUpdate);
    }

    // ... (Pricing logic remains same)
    static calculateFinalPrice(basePrice, profitMargin, salePercentage, isOnSale) {
        const grossPrice = Math.ceil(basePrice * (1 + profitMargin / 100));
        if (!isOnSale || salePercentage <= 0) return grossPrice;
        const rawDiscount = grossPrice * (salePercentage / 100);
        let discount = Math.round(rawDiscount);
        if (discount < 1) discount = 1;
        let finalPrice = grossPrice - discount;
        if (finalPrice < 1) finalPrice = 1;
        return finalPrice;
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

    static PARTS = {
        form: {
            template: "modules/dh-motherboard/templates/motherboard.hbs",
        }
    };

    static DEFAULT_OPTIONS = {
        tag: "form",
        id: "dh-motherboard-app",
        classes: ["dh-motherboard"], 
        window: {
            title: "Motherboard",
            icon: "fa-solid fa-microchip",
            resizable: true
        },
        position: {
            width: 1050,
            height: 750 
        },
        actions: {
            changeQuantity: MotherboardApp.onChangeQuantity,
            processTransaction: MotherboardApp.onProcessTransaction,
            openCompendiumItem: MotherboardApp.onOpenCompendiumItem,
            toggleAvailability: MotherboardApp.onToggleAvailability,
            toggleSale: MotherboardApp.onToggleSale,
            
            // GM Actions
            showAll: MotherboardApp.onShowAll,
            hideAll: MotherboardApp.onHideAll,
            broadcastApp: MotherboardApp.onBroadcastApp,
            openConfig: MotherboardApp.onOpenConfig,
            randomStock: MotherboardApp.onRandomStock,
            
            // New Lock Action
            toggleLock: MotherboardApp.onToggleLock,

            // NAVIGATION Action
            openAugments: MotherboardApp.onOpenAugments
        }
    };

    /* --- NAVIGATION --- */
    static async onOpenAugments(event, target) {
        // Abre a janela de Augments passando o mesmo ator e fecha a atual
        if (this.actor) {
            new AugmentApp({ actor: this.actor }).render(true);
            this.close();
        } else {
             // Se for GM mode sem ator, abre augment mode sem ator (viewing mode)
             new AugmentApp({ actor: null }).render(true);
             this.close();
        }
    }

    /* --- SCROLL HANDLING --- */
    render(options, _options) {
        this._saveScroll();
        return super.render(options, _options);
    }

    _saveScroll() {
        if (!this.element) return;
        const lists = this.element.querySelectorAll(".scroll-list");
        lists.forEach((list, index) => {
            this._scrollPositions.set(index, list.scrollTop);
        });
    }

    _restoreScroll() {
        if (!this.element) return;
        const lists = this.element.querySelectorAll(".scroll-list");
        lists.forEach((list, index) => {
            if (this._scrollPositions.has(index)) {
                list.scrollTop = this._scrollPositions.get(index);
            }
        });
    }

    /** @override */
    _onRender(context, options) {
        super._onRender(context, options);
        this._restoreScroll();

        this.element.addEventListener("input", (event) => {
            if (event.target.classList.contains("qty-input")) {
                this._updateBalancePreview();
                this._updateRowHighlight(event.target);
            }
        });

        const selects = this.element.querySelectorAll("select.price-select");
        selects.forEach(select => {
            select.addEventListener("change", async (event) => {
                event.preventDefault();
                event.stopPropagation();
                
                const itemName = event.target.dataset.itemName;
                const newPrice = parseInt(event.target.value);
                const isBuyCol = !!event.target.closest('.buy-col');
                const type = isBuyCol ? 'buy' : 'sell';

                if (game.user.isGM) {
                    const marketPrices = foundry.utils.deepClone(game.settings.get("dh-motherboard", "marketPrices") || {});
                    let itemPrices = marketPrices[itemName];

                    if (typeof itemPrices !== 'object' || itemPrices === null) {
                         const catalogItem = this.catalog.find(i => i.name === itemName);
                         const defaultP = catalogItem ? catalogItem.defaultPrice : 0;
                         const existingVal = (typeof itemPrices === 'number') ? itemPrices : defaultP;
                         itemPrices = { buy: existingVal, sell: existingVal };
                    }

                    itemPrices[type] = newPrice;
                    marketPrices[itemName] = itemPrices;
                    
                    await game.settings.set("dh-motherboard", "marketPrices", marketPrices);
                    this.render(); 
                }
            });
        });
        
        this._updateBalancePreview();
    }

    _buildCatalog() {
        const catalog = [];
        const analyzePrice = (p) => {
            if (typeof p === 'string' && p.includes('-')) {
                const parts = p.split('-').map(Number);
                const min = parts[0];
                const max = parts[1];
                const options = [];
                for (let i = min; i <= max; i++) options.push(i);
                return { isRange: true, min, max, options, defaultPrice: Math.floor((min + max) / 2) };
            }
            return { isRange: false, defaultPrice: parseInt(p) || 0 };
        };

        if (RULES.items) {
            for (const [category, data] of Object.entries(RULES.items)) {
                if (data.entries) {
                    data.entries.forEach(entry => {
                        const priceData = analyzePrice(entry.price);
                        catalog.push({
                            name: entry.name,
                            category: category,
                            ...priceData
                        });
                    });
                }
            }
        }
        
        if (RULES.special && RULES.special.relic) {
             catalog.push({
                name: "Relic",
                category: "special",
                isRange: false,
                defaultPrice: RULES.special.relic.price
            });
        }
        return catalog;
    }

    /** @override */
    async _prepareContext(options) {
        const isGM = game.user.isGM;
        // Se não tiver ator, e for GM, estamos em Modo Manutenção
        const isMaintenance = isGM && !this.actor;

        const gold = (this.actor) ? (foundry.utils.getProperty(this.actor, "system.gold.coins") || 0) : 0;
        const allItems = (this.actor && this.actor.items) ? this.actor.items.contents : [];
        
        const marketPrices = game.settings.get("dh-motherboard", "marketPrices") || {};
        const availabilityData = game.settings.get("dh-motherboard", "availabilityData") || {};
        const saleData = game.settings.get("dh-motherboard", "saleData") || {};
        
        const profitMargin = game.settings.get("dh-motherboard", "profitMargin") || 0;
        const salePercentage = game.settings.get("dh-motherboard", "salePercentage") || 0;
        
        // NOVO: Verifica estado de bloqueio
        const isShopLocked = game.settings.get("dh-motherboard", "shopLocked");

        const packId = "dh-motherboard.motherboard-items";
        const pack = game.packs.get(packId);
        let compendiumIndex = [];
        if (pack) compendiumIndex = await pack.getIndex({ fields: ["img", "name"] });

        const getCompendiumImage = (itemName) => {
            const entry = compendiumIndex.find(i => i.name.toLowerCase() === itemName.toLowerCase());
            return entry ? entry.img : "icons/svg/item-bag.svg";
        };

        const getPrices = (itemDef) => {
            const stored = marketPrices[itemDef.name];
            let buy, sell;
            
            if (typeof stored === 'object' && stored !== null) {
                buy = stored.buy ?? itemDef.defaultPrice;
                sell = stored.sell ?? itemDef.defaultPrice;
            } else {
                const val = stored ?? itemDef.defaultPrice;
                buy = val;
                sell = val;
            }
            return { buy, sell };
        };
        
        const processItem = (entry, type) => {
            const prices = getPrices(entry);
            const basePrice = (type === 'buy') ? prices.buy : prices.sell;
            const icon = getCompendiumImage(entry.name);
            
            const priceControl = {
                isGM: isGM,
                isRange: entry.isRange,
                options: []
            };

            if (entry.isRange && isGM) {
                priceControl.options = entry.options.map(val => {
                    let label = val;
                    if (type === 'buy') {
                         const isOnSale = saleData[entry.name] === true;
                         label = MotherboardApp.calculateFinalPrice(val, profitMargin, salePercentage, isOnSale);
                    }

                    return {
                        value: val,
                        label: label, 
                        selected: val === basePrice
                    };
                });
            }

            return {
                ...entry,
                icon: icon,
                basePrice: basePrice,
                priceControl: priceControl
            };
        };

        const sortedCatalog = [...this.catalog].sort((a,b) => {
            if (a.category === "special") return 1; 
            if (b.category === "special") return -1;
            return a.name.localeCompare(b.name);
        });

        // --- BUY LIST ---
        const buyList = sortedCatalog.map(itemDef => {
            const item = processItem(itemDef, 'buy');
            const isAvailable = availabilityData[item.name] === true;
            const isOnSale = saleData[item.name] === true;
            const maxBuy = isAvailable ? 999 : 0; 
            const isSoldOut = !isAvailable;
            const finalPrice = MotherboardApp.calculateFinalPrice(item.basePrice, profitMargin, salePercentage, isOnSale);

            return {
                ...item,
                displayPrice: finalPrice, 
                canAfford: isMaintenance ? true : (gold >= finalPrice),
                isAvailable: isAvailable, 
                isOnSale: isOnSale,
                isSoldOut: isSoldOut,
                maxBuy: maxBuy
            };
        });

        // --- SELL LIST ---
        const sellList = sortedCatalog.map(itemDef => {
            const item = processItem(itemDef, 'sell');
            const actorItem = allItems.find(i => i.name.toLowerCase() === item.name.toLowerCase());
            const qtyOwned = actorItem ? (foundry.utils.getProperty(actorItem, "system.quantity") || 0) : 0;
            const displayIcon = (actorItem && actorItem.img !== "icons/svg/item-bag.svg") ? actorItem.img : item.icon;

            return {
                ...item,
                displayPrice: item.basePrice,
                icon: displayIcon, 
                id: actorItem ? actorItem.id : `virtual_${item.name}`,
                currentQty: isMaintenance ? "-" : qtyOwned,
                hasItem: isMaintenance ? true : (qtyOwned > 0)
            };
        });

        return {
            actorName: this.actor ? this.actor.name : "GM Maintenance Mode",
            currentGold: gold,
            buyList: buyList,
            sellList: sellList,
            hasSellItems: true,
            isGM: isGM,
            isMaintenance: isMaintenance,
            profitMargin: profitMargin,
            salePercentage: salePercentage,
            isShopLocked: isShopLocked // Passa para o template
        };
    }

    /* --- GM ACTIONS --- */

    static async onShowAll(event, target) {
        if (!game.user.isGM) return;
        const catalog = this._buildCatalog();
        const newData = {};
        catalog.forEach(item => newData[item.name] = true);
        await game.settings.set("dh-motherboard", "availabilityData", newData);
    }

    static async onHideAll(event, target) {
        if (!game.user.isGM) return;
        await game.settings.set("dh-motherboard", "availabilityData", {});
    }

    static async onBroadcastApp(event, target) {
        if (!game.user.isGM) return;
        
        ui.notifications.info("Broadcasting Motherboard to all players...");
        console.log("DH Motherboard | Updating 'openStoreRequest' setting to broadcast UI.");
        
        await game.settings.set("dh-motherboard", "openStoreRequest", {
            target: "all",
            senderId: game.user.id,
            time: Date.now()
        });
    }

    static async onOpenConfig(event, target) {
        if (!game.user.isGM) return;
        new MotherboardConfig().render(true);
    }

    // NOVO: Action para alternar o Lock
    static async onToggleLock(event, target) {
        if (!game.user.isGM) return;
        const current = game.settings.get("dh-motherboard", "shopLocked");
        const newState = !current;
        await game.settings.set("dh-motherboard", "shopLocked", newState);
        
        if (newState) ui.notifications.warn("Shop Locked for players.");
        else ui.notifications.info("Shop Unlocked for players.");
    }

    static async onToggleAvailability(event, target) {
        if (!game.user.isGM) return;
        const itemName = target.dataset.itemName;
        const currentData = foundry.utils.deepClone(game.settings.get("dh-motherboard", "availabilityData") || {});
        currentData[itemName] = !currentData[itemName];
        await game.settings.set("dh-motherboard", "availabilityData", currentData);
    }

    static async onToggleSale(event, target) {
        if (!game.user.isGM) return;
        const itemName = target.dataset.itemName;
        const currentData = foundry.utils.deepClone(game.settings.get("dh-motherboard", "saleData") || {});
        currentData[itemName] = !currentData[itemName];
        await game.settings.set("dh-motherboard", "saleData", currentData);
    }

    static async onRandomStock(event, target) {
        if (!game.user.isGM) return;

        const content = `
        <form>
            <div class="form-group" style="display:flex; flex-direction:column; gap:5px;">
                <label>Select Stock Level:</label>
                <select name="stockLevel" style="width:100%">
                    <option value="d6">Very Low (d6) - No Relics</option>
                    <option value="d8">Low (d8) - No Relics</option>
                    <option value="d10" selected>Normal (d10)</option>
                    <option value="d12">High (d12)</option>
                    <option value="d12p2">Very High (d12+2)</option>
                </select>
            </div>
            <div class="form-group" style="display:flex; flex-direction:column; gap:5px; margin-top:10px;">
                <label>Items on Sale:</label>
                <select name="saleCount" style="width:100%">
                    <option value="0" selected>0 (None)</option>
                    <option value="1">1 Item</option>
                    <option value="2">2 Items</option>
                    <option value="3">3 Items</option>
                    <option value="4">4 Items</option>
                    <option value="5">5 Items</option>
                </select>
            </div>
        </form>`;

        const result = await DialogV2.wait({
            window: { title: "Randomize Stock", icon: "fa-solid fa-dice" },
            content: content,
            buttons: [{
                action: "roll",
                label: "Randomize",
                icon: "fa-solid fa-dice",
                callback: (event, button, dialog) => {
                    const form = button.closest("form");
                    return {
                        level: new FormData(form).get("stockLevel"),
                        saleCount: parseInt(new FormData(form).get("saleCount"))
                    };
                }
            }, {
                action: "cancel",
                label: "Cancel"
            }],
            default: "roll",
            close: () => null
        });

        if (result) {
            await MotherboardApp.processRandomStock(result.level, result.saleCount, this);
        }
    }

    static async processRandomStock(level, saleCount, appInstance) {
        // ... (Mesma lógica de random stock)
        let formula = "1d10";
        let allowRelic = true;

        switch(level) {
            case "d6": formula = "1d6"; allowRelic = false; break;
            case "d8": formula = "1d8"; allowRelic = false; break;
            case "d10": formula = "1d10"; allowRelic = true; break;
            case "d12": formula = "1d12"; allowRelic = true; break;
            case "d12p2": formula = "1d12 + 2"; allowRelic = true; break;
        }

        const roll = await new Roll(formula).evaluate();
        const count = Math.max(1, roll.total);
        
        console.log(`DH Motherboard | Randomizing Stock: Level ${level}, Rolling ${formula} = ${count} items.`);

        const tempApp = new MotherboardApp({actor: null}); 
        const fullCatalog = tempApp._buildCatalog();

        let candidates = fullCatalog.filter(i => {
            if (!allowRelic && i.category === "special") return false;
            return true;
        });

        for (let i = candidates.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
        }

        const selectedItems = candidates.slice(0, count);
        const newAvailability = {};
        const newMarketPrices = foundry.utils.deepClone(game.settings.get("dh-motherboard", "marketPrices") || {});
        const newSaleData = {}; 

        selectedItems.forEach(item => {
            newAvailability[item.name] = true;
            if (item.isRange) {
                const min = item.min;
                const max = item.max;
                const randomPrice = Math.floor(Math.random() * (max - min + 1)) + min;
                newMarketPrices[item.name] = { buy: randomPrice, sell: randomPrice };
            }
        });

        const itemsForSalePool = [...selectedItems];
        for (let i = itemsForSalePool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [itemsForSalePool[i], itemsForSalePool[j]] = [itemsForSalePool[j], itemsForSalePool[i]];
        }

        const actualSaleCount = Math.min(saleCount, itemsForSalePool.length);
        const onSaleItems = itemsForSalePool.slice(0, actualSaleCount);

        onSaleItems.forEach(item => {
            newSaleData[item.name] = true;
        });

        await game.settings.set("dh-motherboard", "marketPrices", newMarketPrices);
        await game.settings.set("dh-motherboard", "saleData", newSaleData);
        await game.settings.set("dh-motherboard", "availabilityData", newAvailability);
        
        ui.notifications.info(`Stock randomized! ${count} items available, ${actualSaleCount} on sale.`);
    }

    /* --- UI & TRANSACTION LOGIC --- */
    
    _updateRowHighlight(input) {
        const row = input.closest(".item-row");
        if (row) {
            const val = parseInt(input.value) || 0;
            if (val > 0) {
                row.classList.add("modified");
                row.style.background = "rgba(201, 160, 96, 0.25)";
            } else {
                row.classList.remove("modified");
                row.style.background = "";
            }
        }
    }

    _updateBalancePreview() {
        if (!this.actor) return; 

        const gold = foundry.utils.getProperty(this.actor, "system.gold.coins") || 0;
        let totalSellValue = 0;
        let totalBuyCost = 0;

        const inputs = this.element.querySelectorAll('input.qty-input');
        
        inputs.forEach(input => {
            if (input.disabled || input.closest(".disabled-row")) return;

            const qty = parseInt(input.value) || 0;
            if (qty <= 0) return;
            const key = input.dataset.key;
            
            let price = 0;
            const priceSelect = input.closest('.item-row').querySelector('select.price-select');
            const priceDiv = input.closest('.item-row').querySelector('.col-price');

            if (key.startsWith("sell_")) {
                if (priceSelect) price = parseInt(priceSelect.value); 
                else price = parseInt(priceDiv.innerText.trim());
                totalSellValue += (price * qty);
            } 
            else if (key.startsWith("buy_")) {
                if (priceSelect) {
                    const baseP = parseInt(priceSelect.value);
                    const margin = game.settings.get("dh-motherboard", "profitMargin") || 0;
                    
                    const itemName = key.replace("buy_", "");
                    const saleData = game.settings.get("dh-motherboard", "saleData") || {};
                    const salePerc = game.settings.get("dh-motherboard", "salePercentage") || 0;
                    const isOnSale = !!saleData[itemName];
                    
                    price = MotherboardApp.calculateFinalPrice(baseP, margin, salePerc, isOnSale);
                } else {
                    price = parseInt(priceDiv.innerText.replace(/[^0-9]/g, '')) || 0;
                }
                totalBuyCost += (price * qty);
            }
        });

        const netChange = totalSellValue - totalBuyCost;
        const projected = gold + netChange;

        const displayEl = this.element.querySelector(".balance-preview");
        if (displayEl) {
            if (netChange === 0) {
                displayEl.innerHTML = ""; 
            } else {
                const isLoss = projected < gold; 
                const color = isLoss ? "#ff6060" : "#a0c960";
                const arrow = `<i class="fa-solid fa-arrow-right-long" style="margin:0 10px; color:#888;"></i>`;
                displayEl.innerHTML = `${arrow} <span style="color:${color}; font-weight:bold;">${projected} Q</span>`;
                if (projected < 0) displayEl.insertAdjacentHTML('beforeend', ` <span style="font-size:0.8em; color:#ff6060; margin-left:5px;">(Insufficient Funds)</span>`);
            }
        }
    }

    static onChangeQuantity(event, target) {
        const key = target.dataset.key; 
        const action = target.dataset.actionType;
        const input = this.element.querySelector(`input[data-key="${key}"]`);
        if (!input || input.disabled || input.closest(".disabled-row")) return; 
        let val = parseInt(input.value) || 0;
        const max = input.max ? parseInt(input.max) : 999;
        if (action === "add") { if (val < max) val++; } 
        else if (action === "sub") { if (val > 0) val--; }
        input.value = val;
        input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    static async onOpenCompendiumItem(event, target) {
        const itemName = target.dataset.itemName;
        if (!itemName) return;
        const packId = "dh-motherboard.motherboard-items";
        const pack = game.packs.get(packId);
        if (!pack) return;
        const index = await pack.getIndex();
        const entry = index.find(e => e.name.toLowerCase() === itemName.toLowerCase());
        if (!entry) return;
        const doc = await pack.getDocument(entry._id);
        doc.sheet.render(true);
    }

    static async onProcessTransaction(event, target) {
        event.preventDefault();
        
        // NOVO: Verifica se está bloqueado para jogadores
        const isShopLocked = game.settings.get("dh-motherboard", "shopLocked");
        if (isShopLocked && !game.user.isGM) {
            ui.notifications.warn("The shop is currently locked by the GM.");
            return;
        }
        
        // Proteção contra uso sem ator
        if (!this.actor) {
            ui.notifications.warn("Motherboard: Maintenance Mode - No active wallet to transact with.");
            return;
        }

        const inputs = this.element.querySelectorAll("input.qty-input");
        const currentGold = foundry.utils.getProperty(this.actor, "system.gold.coins") || 0;
        let totalBuyCost = 0;
        let totalSellValue = 0;
        const transactionLog = [];
        const updates = [];
        const creations = [];
        const deletions = [];

        const pack = game.packs.get("dh-motherboard.motherboard-items");
        const index = pack ? await pack.getIndex({fields:["img"]}) : [];
        const getImg = (name) => {
            const entry = index.find(i => i.name.toLowerCase() === name.toLowerCase());
            return entry ? entry.img : "icons/svg/item-bag.svg";
        };

        const currentAvailability = game.settings.get("dh-motherboard", "availabilityData") || {};
        const saleData = game.settings.get("dh-motherboard", "saleData") || {};
        const profitMargin = game.settings.get("dh-motherboard", "profitMargin") || 0;
        const salePercentage = game.settings.get("dh-motherboard", "salePercentage") || 0;

        for (const input of inputs) {
            if (input.closest(".hidden") || input.disabled || input.closest(".disabled-row")) continue;
            const val = parseInt(input.value) || 0;
            if (val <= 0) continue;

            const key = input.dataset.key;
            let price = 0;
            
            const priceSelect = input.closest('.item-row').querySelector('select.price-select');
            const priceDiv = input.closest('.item-row').querySelector('.col-price');
            
            if (key.startsWith("sell_")) {
                 if (priceSelect) price = parseInt(priceSelect.value);
                 else price = parseInt(priceDiv.innerText.replace(/[^0-9]/g, ''));

                const itemId = key.replace("sell_", "");
                if (itemId.startsWith("virtual_")) continue;
                const item = this.actor.items.get(itemId);
                if (!item) continue;

                const value = price * val;
                totalSellValue += value;

                const currentQty = foundry.utils.getProperty(item, "system.quantity") ?? 0;
                const newQty = Math.max(0, currentQty - val);
                if (newQty === 0) deletions.push(itemId);
                else updates.push({ _id: itemId, "system.quantity": newQty });
                transactionLog.push({ name: item.name, img: getImg(item.name), amount: val, action: "Sold", total: value });

            } else if (key.startsWith("buy_")) {
                const itemName = key.replace("buy_", "");
                const isAllowed = currentAvailability[itemName] === true;
                if (!isAllowed) { ui.notifications.error(`Item ${itemName} is no longer available.`); this.render(); return; }

                let baseP = 0;
                if (priceSelect) {
                    baseP = parseInt(priceSelect.value);
                } else {
                    const textVal = priceDiv.innerText.replace(/[^0-9]/g, '');
                    price = parseInt(textVal);
                }

                if (priceSelect) {
                    const isOnSale = !!saleData[itemName];
                    price = MotherboardApp.calculateFinalPrice(baseP, profitMargin, salePercentage, isOnSale);
                }

                const cost = price * val;
                totalBuyCost += cost;

                const existingItem = this.actor.items.find(i => i.name.toLowerCase() === itemName.toLowerCase());
                const compendiumImg = getImg(itemName);

                if (existingItem) {
                    const pendingUpdate = updates.find(u => u._id === existingItem.id);
                    const currentQty = foundry.utils.getProperty(existingItem, "system.quantity") ?? 0;
                    if (pendingUpdate) pendingUpdate["system.quantity"] += val;
                    else updates.push({ _id: existingItem.id, "system.quantity": currentQty + val });
                } else {
                    const pendingCreate = creations.find(c => c.name === itemName);
                    if (pendingCreate) pendingCreate["system.quantity"] += val;
                    else creations.push({ name: itemName, type: "loot", img: compendiumImg, "system.quantity": val });
                }

                transactionLog.push({ name: itemName, img: compendiumImg, amount: val, action: "Bought", total: cost });
            }
        }

        if (transactionLog.length === 0) { ui.notifications.info("No items selected."); return; }

        const netCost = totalBuyCost - totalSellValue;
        if (currentGold < netCost) { ui.notifications.error(`Insufficient Quantum. Need ${netCost} Q.`); return; }

        const goldDelta = totalSellValue - totalBuyCost;

        console.log("DH Motherboard | Updating Local Actor...");
        try {
            if (deletions.length > 0) await this.actor.deleteEmbeddedDocuments("Item", deletions);
            if (updates.length > 0) await this.actor.updateEmbeddedDocuments("Item", updates);
            if (creations.length > 0) await this.actor.createEmbeddedDocuments("Item", creations);
            await this.actor.update({ "system.gold.coins": currentGold + goldDelta });
        } catch (err) {
            console.error("DH Motherboard | System Error:", err);
            ui.notifications.warn("Transaction complete, but visual glitches occurred.");
        }
        
        // --- PLAY SOUND (Broadcast = true) ---
        foundry.audio.AudioHelper.play({src: "modules/dh-motherboard/assets/audio/click.mp3", volume: 1.0}, true);

        await this._sendTransactionMessage(transactionLog, goldDelta);
        this.render();
    }

    async _sendTransactionMessage(log, goldDelta) {
        if (!this.actor) return;
        let listRows = "";
        log.forEach(entry => {
            const color = entry.action === "Sold" ? "#a0c960" : "#c96060"; 
            listRows += `
                <li style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; padding: 4px; border-bottom: 1px solid rgba(201, 160, 96, 0.3);">
                    <div style="display:flex; align-items:center;">
                        <img src="${entry.img}" width="24" height="24" style="border:none; margin-right:8px;"/>
                        <span style="color: #ffffff;">${entry.action} <strong>${entry.amount}x</strong> ${entry.name}</span>
                    </div>
                    <span style="color: ${color}; font-weight:bold;">${entry.total} Q</span>
                </li>`;
        });
        const totalColor = goldDelta >= 0 ? "#a0c960" : "#c96060";
        const totalSign = goldDelta >= 0 ? "+" : "";
        const content = `
        <div class="chat-card" style="border: 2px solid #C9A060; border-radius: 8px; overflow: hidden; background: #191919;">
            <header class="card-header" style="background: #191919; padding: 8px; border-bottom: 2px solid #C9A060;">
                <h3 style="margin: 0; color: #C9A060; font-family: 'Aleo', serif; text-align: center; text-transform: uppercase;">MOTHERBOARD RECEIPT</h3>
            </header>
            <div class="card-content" style="padding: 15px; color: #ffffff; background: #191919;">
                <p style="text-align: center; color: #C9A060; font-family: 'Lato', sans-serif;"><strong>${this.actor.name}</strong> transaction:</p>
                <ul style="list-style: none; padding: 0; margin: 10px 0;">${listRows}</ul>
                <div style="text-align: right; border-top: 1px solid #C9A060; padding-top: 5px; margin-top: 10px;">
                    <span style="color: #ccc; margin-right: 10px;">Net Change:</span>
                    <span style="font-size: 1.2em; color: ${totalColor};">${totalSign}${goldDelta} Quantum</span>
                </div>
            </div>
        </div>`;
        await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor: this.actor }), content: content });
    }
}