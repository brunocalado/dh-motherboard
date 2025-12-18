/**
 * DH Motherboard - Scrap Reward Logic
 * Encapsulates the logic from the Remnant Loot Generator Macro
 * Updated for V13
 * FIX V7: Saves user preferences (flags) to remember last used options.
 */

const { DialogV2 } = foundry.applications.api;

export class ScrapSystem {
    
    static async remnantLootGenerator() {
        // Define the loot table based on difficulty and remnant amount
        const lootTable = {
            "A few remnants": {
                "Easy Fight": { shards: 2, metals: 0, components: 0 },
                "Standard Fight": { shards: 2, metals: 1, components: 0 },
                "Difficult Fight": { shards: 2, metals: 1, components: 1 },
                "Very Difficult Fight": { shards: 2, metals: 2, components: 1 }
            },
            "Mostly remnants": {
                "Easy Fight": { shards: 2, metals: 1, components: 0 },
                "Standard Fight": { shards: 2, metals: 2, components: 1 },
                "Difficult Fight": { shards: 3, metals: 2, components: 1 },
                "Very Difficult Fight": { shards: 3, metals: 3, components: 2 }
            },
            "All remnants": {
                "Easy Fight": { shards: 2, metals: 1, components: 1 },
                "Standard Fight": { shards: 3, metals: 2, components: 2 },
                "Difficult Fight": { shards: 3, metals: 3, components: 2 },
                "Very Difficult Fight": { shards: 4, metals: 3, components: 3 }
            }
        };

        // 1. Retrieve Saved Options (or set defaults)
        const savedOptions = game.user.getFlag("dh-motherboard", "scrapGenOptions") || {
            difficulty: "Standard Fight",
            remnants: "A few remnants",
            relicChance: "none"
        };

        // Helper to mark option as selected
        const isSelected = (val, savedVal) => val === savedVal ? "selected" : "";

        // Create the dialog HTML with Relic Option and Saved Defaults
        const content = `
            <form class="dh-motherboard-dialog">
                <div class="form-group" style="margin-bottom: 15px;">
                    <label style="display:block; font-weight:bold; margin-bottom:5px;">Battle Difficulty:</label>
                    <select name="difficulty" style="width: 100%;">
                        <option value="Easy Fight" ${isSelected("Easy Fight", savedOptions.difficulty)}>Easy Fight</option>
                        <option value="Standard Fight" ${isSelected("Standard Fight", savedOptions.difficulty)}>Standard Fight</option>
                        <option value="Difficult Fight" ${isSelected("Difficult Fight", savedOptions.difficulty)}>Difficult Fight</option>
                        <option value="Very Difficult Fight" ${isSelected("Very Difficult Fight", savedOptions.difficulty)}>Very Difficult Fight</option>
                    </select>
                </div>
                <div class="form-group" style="margin-bottom: 15px;">
                    <label style="display:block; font-weight:bold; margin-bottom:5px;">Amount of Remnants:</label>
                    <select name="remnants" style="width: 100%;">
                        <option value="A few remnants" ${isSelected("A few remnants", savedOptions.remnants)}>A few remnants</option>
                        <option value="Mostly remnants" ${isSelected("Mostly remnants", savedOptions.remnants)}>Mostly remnants</option>
                        <option value="All remnants" ${isSelected("All remnants", savedOptions.remnants)}>All remnants</option>
                    </select>
                </div>
                <div class="form-group">
                    <label style="display:block; font-weight:bold; margin-bottom:5px;">Relic Chance:</label>
                    <select name="relicChance" style="width: 100%;">
                        <option value="none" ${isSelected("none", savedOptions.relicChance)}>None (0%)</option>
                        <option value="very_low" ${isSelected("very_low", savedOptions.relicChance)}>Very Low (10%)</option>
                        <option value="low" ${isSelected("low", savedOptions.relicChance)}>Low (25%)</option>
                        <option value="normal" ${isSelected("normal", savedOptions.relicChance)}>Normal (50%)</option>
                        <option value="high" ${isSelected("high", savedOptions.relicChance)}>High (75%)</option>
                        <option value="always" ${isSelected("always", savedOptions.relicChance)}>Always (100%)</option>
                    </select>
                </div>
            </form>
        `;

        const result = await DialogV2.wait({
            window: { title: "Remnant Loot Generator", icon: "fa-solid fa-recycle" },
            content: content,
            buttons: [{
                action: "generate",
                label: "Generate Loot",
                icon: "fa-solid fa-dice",
                callback: async (event, button, dialog) => {
                    const form = button.closest(".window-content").querySelector("form");
                    const formData = new FormData(form);
                    
                    const data = {
                        difficulty: formData.get("difficulty"),
                        remnants: formData.get("remnants"),
                        relicChance: formData.get("relicChance")
                    };

                    // Save choices to User Flags for next time
                    await game.user.setFlag("dh-motherboard", "scrapGenOptions", data);

                    return data;
                }
            }, {
                action: "cancel",
                label: "Cancel",
                icon: "fa-solid fa-times"
            }],
            default: "generate",
            close: () => null
        });

        if (result) {
            // Check for selected tokens
            const tokens = canvas.tokens.controlled;

            if (tokens.length === 0) {
                // Generate once for chat (null actor)
                await ScrapSystem.generateLoot(result.difficulty, result.remnants, result.relicChance, lootTable, null);
            } else {
                // Loop through ALL selected tokens and generate individually
                ui.notifications.info(`Generating loot for ${tokens.length} tokens...`);
                for (const token of tokens) {
                    if (token.actor) {
                        await ScrapSystem.generateLoot(result.difficulty, result.remnants, result.relicChance, lootTable, token.actor);
                    }
                }
            }
        }
    }

    /**
     * Generates loot for a specific actor.
     * @param {string} difficulty 
     * @param {string} remnants 
     * @param {string} relicChanceKey - none, very_low, low, normal, high, always
     * @param {Object} lootTable 
     * @param {Actor|null} targetActor - The actor receiving the items
     */
    static async generateLoot(difficulty, remnants, relicChanceKey, lootTable, targetActor = null) {
        try {
            const lootAmounts = lootTable[remnants][difficulty];
            
            // 1. Load Tables Compendium
            const tablesPack = game.packs.get("dh-motherboard.motherboard-tables");
            if (!tablesPack) {
                ui.notifications.error("Compendium 'dh-motherboard.motherboard-tables' not found!");
                return;
            }
            await tablesPack.getDocuments(); 
            
            const shardsTable = tablesPack.contents.find(t => t.name === "Shards");
            const metalsTable = tablesPack.contents.find(t => t.name === "Metals");
            const componentsTable = tablesPack.contents.find(t => t.name === "Components");

            if (!shardsTable || !metalsTable || !componentsTable) {
                ui.notifications.error("One or more required tables (Shards, Metals, Components) not found in the compendium!");
                return;
            }

            // 2. Load Items Compendium (Source of Truth)
            const itemsPack = game.packs.get("dh-motherboard.motherboard-items");
            let itemsIndex = [];
            if (itemsPack) {
                itemsIndex = await itemsPack.getIndex();
            }

            const listItems = [];

            // --- PROCESS ROLL HELPER ---
            const processRolls = async (table, count, label, icon, color) => {
                if (count <= 0) return;
                
                listItems.push(`<li style="margin-top: 8px; font-weight: bold; color: ${color}; border-bottom: 1px solid rgba(255,255,255,0.1);">${icon} ${label} (${count})</li>`);

                for (let i = 0; i < count; i++) {
                    const roll = await table.roll();
                    const result = roll.results[0];
                    
                    let resultName = result.name || result.description || "Unknown Item";
                    let itemDoc = null;
                    let displayImg = result.img || "icons/svg/item-bag.svg";

                    // A. Priority: Compendium Lookup
                    if (itemsPack && itemsIndex.length > 0) {
                        const entry = itemsIndex.find(i => i.name === resultName);
                        if (entry) itemDoc = await itemsPack.getDocument(entry._id);
                    }

                    // B. Fallback: Table Result Link
                    if (!itemDoc && result.documentUuid) {
                         try { itemDoc = await fromUuid(result.documentUuid); } catch (e) {}
                    }

                    // C. Process Item
                    if (itemDoc) {
                        displayImg = itemDoc.img;
                        const creationData = game.items.fromCompendium(itemDoc);
                        if (targetActor) await Item.implementation.create(creationData, { parent: targetActor });
                    } else {
                        console.warn(`Motherboard | Could not find item document for result: ${resultName}`);
                    }
                    
                    // D. Log for Chat
                    listItems.push(`
                        <li style="display: flex; align-items: center; justify-content: flex-start; margin-bottom: 2px; padding: 3px 0; padding-left: 10px;">
                            <img src="${displayImg}" width="20" height="20" style="border:none; margin-right:8px;"/>
                            <span style="color: #ccc;">${resultName}</span>
                        </li>
                    `);
                }
            };

            // --- STANDARD ROLLS ---
            await processRolls(shardsTable, lootAmounts.shards, "Shards", "⚡", "#60c9a0");
            await processRolls(metalsTable, lootAmounts.metals, "Metals", "🔩", "#a0c960");
            await processRolls(componentsTable, lootAmounts.components, "Components", "⚙️", "#c96060");

            // --- RELIC LOGIC ---
            const relicProbabilities = {
                "none": 0,
                "very_low": 0.10,
                "low": 0.25,
                "normal": 0.50,
                "high": 0.75,
                "always": 1.0
            };

            const chance = relicProbabilities[relicChanceKey] || 0;
            const rollCheck = Math.random();

            if (rollCheck < chance) {
                // Relic Success!
                listItems.push(`<li style="margin-top: 8px; font-weight: bold; color: #a560c9; border-bottom: 1px solid rgba(255,255,255,0.1);"><i class="fa-solid fa-gem"></i> Special (1)</li>`);
                
                let relicDoc = null;
                const relicName = "Relic";
                const relicUuid = "Compendium.dh-motherboard.motherboard-items.Item.LpsdRbMVLbcr1RRL";
                
                // 1. Try finding by name in the pack index
                if (itemsPack && itemsIndex.length > 0) {
                    const entry = itemsIndex.find(i => i.name === relicName);
                    if (entry) relicDoc = await itemsPack.getDocument(entry._id);
                }

                // 2. Fallback: Try direct UUID provided by user
                if (!relicDoc) {
                    try {
                        relicDoc = await fromUuid(relicUuid);
                    } catch (e) {
                        console.warn("Motherboard | Failed to fetch Relic by UUID:", e);
                    }
                }

                if (relicDoc) {
                    const creationData = game.items.fromCompendium(relicDoc);
                    if (targetActor) await Item.implementation.create(creationData, { parent: targetActor });
                    
                    listItems.push(`
                        <li style="display: flex; align-items: center; justify-content: flex-start; margin-bottom: 2px; padding: 3px 0; padding-left: 10px;">
                            <img src="${relicDoc.img}" width="20" height="20" style="border:none; margin-right:8px;"/>
                            <span style="color: #dcb0ff;">${relicDoc.name}</span>
                        </li>
                    `);
                } else {
                     listItems.push(`<li style="color: #999; font-style: italic; padding-left: 10px;">Relic won but item not found! (UUID: ${relicUuid})</li>`);
                }
            }

            // --- CHAT MESSAGE ---
            // Footer is conditional: Only shows if there is a target actor
            const footer = targetActor 
                ? `<div style="text-align: center; margin-top: 15px; font-size: 0.8em; color: #666; font-style: italic;">
                      Items added to <strong>${targetActor.name}</strong>
                   </div>`
                : "";

            const content = `
            <div class="chat-card" style="border: 2px solid #C9A060; border-radius: 8px; overflow: hidden; background: #191919;">
                <header class="card-header" style="background: #191919; padding: 8px; border-bottom: 2px solid #C9A060;">
                    <h3 style="margin: 0; color: #C9A060; font-family: 'Aleo', serif; text-align: center; text-transform: uppercase;">
                        <i class="fa-solid fa-recycle"></i> SCRAP REWARD
                    </h3>
                </header>
                <div class="card-content" style="padding: 15px; color: #ffffff; background: #191919;">
                    <div style="text-align: center; margin-bottom: 10px; font-size: 0.9em; color: #888;">
                        <p style="margin:0;"><strong>Difficulty:</strong> ${difficulty}</p>
                        <p style="margin:0;"><strong>Yield:</strong> ${remnants}</p>
                    </div>
                    
                    <hr style="border: 0; border-top: 1px solid #C9A060; opacity: 0.3; margin: 5px 0 10px 0;">

                    <ul style="list-style: none; padding: 0; margin: 0;">
                        ${listItems.join("")}
                    </ul>
                    
                    ${footer}
                </div>
            </div>`;

            ChatMessage.create({
                user: game.user.id,
                content: content,
                style: CONST.CHAT_MESSAGE_STYLES.OTHER 
            });
            
            // Deduplicate only if actor exists
            if (targetActor) {
                await ScrapSystem.removeDuplicatesFromActor(targetActor); 
            }
            
        } catch (error) {
            console.error("Motherboard | Error generating remnant loot:", error);
            ui.notifications.error("Error generating loot. Check console for details.");
        }
    }

    static async removeDuplicatesFromActor(actor) {
        if (!actor) return;

        const targetItems = [
            "Battery", "Capacitor", "Circuit", "Disc", "Fuse", "Relay",
            "Aluminum", "Cobalt", "Copper", "Gold", "Platinum", "Silver",
            "Coil", "Crystal", "Gear", "Lens", "Trigger", "Wire", "Relic"
        ];

        const lootItems = actor.items.filter(item => 
            item.type === "loot" && targetItems.includes(item.name)
        );

        if (lootItems.length === 0) return;

        const groupedItems = {};
        const itemsToDelete = [];

        for (const item of lootItems) {
            const itemName = item.name;
            const quantity = item.system.quantity || 1;

            if (!groupedItems[itemName]) {
                groupedItems[itemName] = {
                    item: item,
                    totalQuantity: quantity,
                    duplicates: []
                };
            } else {
                groupedItems[itemName].totalQuantity += quantity;
                groupedItems[itemName].duplicates.push(item);
                itemsToDelete.push(item.id);
            }
        }

        const updates = [];
        let consolidatedCount = 0;

        for (const [itemName, data] of Object.entries(groupedItems)) {
            if (data.duplicates.length > 0) {
                updates.push({
                    _id: data.item.id,
                    "system.quantity": data.totalQuantity
                });
                consolidatedCount += data.duplicates.length;
            }
        }

        try {
            if (itemsToDelete.length > 0) await actor.deleteEmbeddedDocuments("Item", itemsToDelete);
            if (updates.length > 0) await actor.updateEmbeddedDocuments("Item", updates);
            
            if (consolidatedCount > 0) {
                console.log(`Motherboard | Consolidated ${consolidatedCount} duplicate loot items for ${actor.name}`);
            }
        } catch (error) {
            console.error("Motherboard | Error consolidating loot items:", error);
        }  
    }
}
