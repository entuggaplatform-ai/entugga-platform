Overview of the Costing Logic in the Provided Excel SheetThe provided Excel sheet ("Sheet1" from "ENTUGGA UGANDA DEREK USA 14 DAYS MODEL FINAL GIVEN.xlsx") represents a detailed costing model for a 14-day private safari tour in Uganda for 2 participants (pax), running from June 15, 2026, to June 28, 2026. The model calculates the total operational costs (real costing) based on daily breakdowns across various expense categories, then applies a markup to arrive at the selling price. It also includes an exchange rate for converting markup to Ugandan Shillings (UGX) and references alternative pricing configurations (e.g., with/without guide, chimps tracking, etc.).The sheet uses a tabular structure for daily itineraries and costs, followed by summary calculations. All costs are in USD unless specified otherwise. The logic emphasizes additive summation for totals, division for per-person costs, and multiplication for markup and currency conversion. I'll break it down section by section, explaining every calculation, assumption, and logic evident in the sheet, including how columns interact and any implicit rules (e.g., zeros or empties treated as zero). This can serve as a blueprint for refining your tour company's costing tool—e.g., by automating sums, handling optional categories, or incorporating variants.1. Setup and Global ParametersNumber of Pax (Participants): Located in cell B3 (value: 2) and referenced in C21:D21 (NUMBER OF PAX, 2). This is used to calculate per-person costs and quotes. Logic: Assumes all costs are for the entire group unless specified (e.g., permits might be per person, but summed as group totals here).
Exchange Rate: Located in row 3 (1US$ = 3650, likely USD to UGX). Used only for converting markup amount to UGX. Logic: Multiplication of USD value by this rate for local currency equivalent. No other conversions are applied in the sheet.
Date Handling: Dates are in Excel serial format (e.g., 46188 for June 15, 2026). Logic: Sequential increment by 1 each day (46188 to 46201). This ensures chronological tracking but has no direct impact on calculations—it's for reference and could be used in a tool to validate itinerary feasibility or seasonal pricing adjustments.
Meal Plans: Appears in the last column (V) for each day (e.g., BB for Bed & Breakfast, HB for Half Board, FB for Full Board). Not used in calculations; it's informational for itinerary planning. In a refined tool, this could link to meal cost adjustments if not already bundled in other categories.

2. Daily Cost Breakdown Structure   The core table spans rows 6–19 (days 1–14) and columns A–U (with V for meal plan). Each row represents one day, with costs entered manually in relevant categories. Empty cells or commas (,,) in the data are treated as 0 for summation purposes.Columns and Their Roles:A: Day number (1 to 14). Sequential integer; no calculation, just indexing.
B: Date (Excel serial). Increments by 1 daily; no direct calculation impact.
C: Itinerary (text description, e.g., "Euro -Entebbe"). Informational; could influence category costs (e.g., park-related days trigger Park Ent. fees).
D: Hotel (text, e.g., "Via Via Lodge"). Informational; likely ties to H.Cost.
E: Accom. (Accommodation). Values are either 0 or empty (treated as 0). No non-zero values in this sheet, so sum is 0 (E20: 0). Logic: Possibly intended for separate accommodation fees (e.g., upgrades), but unused here. In summations, it's included but contributes nothing. Suggestion for tool: Make this optional or merge with H.Cost if redundant.
F: H.Cost (likely Hotel Cost). Daily hotel/lodge fees (e.g., 80 on day 1, 150 on day 2). Values vary by hotel and day; sum to category total.
G: Fuel (first Fuel column). Fuel costs for travel that day (e.g., 500 on day 1, 0 on others where no major drive).
H: Park Ent. (Park Entrance). Fees for national parks (e.g., 80 on days 5,6,7,9,10,12).
I: Ziwa (Ziwa Rhino Sanctuary). Specific fee (e.g., 100 on day 1? Wait, day 1:100 under Permits? Wait, alignment: On day 4: perhaps shifted, but in data it's under Ziwa:0 mostly, 260 on day 7? No.
Wait, correcting per data: Ziwa column is I (after Park Ent.), values: day1:0, but day4:0 (Ziwa day), actually day4 has 0 in Ziwa, but perhaps bundled elsewhere.
J: Permits. High-value items like gorilla permits (e.g., 1600 on day 11 for gorillas).
K: Walks. Guided walking safaris (e.g., 50 on day 3, day 5, day 10).
L: Boat. Boat safari fees (e.g., 0 on day 3, 56 on day 7? Day7:56 in Boat? Day7 data: after walks 0, boat:56, yes).
M: Guide All (Guide Allowance). Daily guide fee (e.g., 50 most days).
N: *Car Hire. Vehicle rental (e.g., 70 most days).
O: Gifts. Not used (all 0).
P: Fuel (second Fuel column). Not used (all 0). Logic: Possibly for additional fuel (e.g., generator), but redundant here. Suggestion: Consolidate Fuel columns in your tool.
Q: Car Entry. Vehicle entry to parks (e.g., 80 on day 1? Day1:80 in Water? Alignment: Q is Car Entry, day1:80 in Q yes).
R: Water. Bottled water or similar (e.g., 50 on day 1).
S: Emergcy. (Emergency). Not used (all 0).
T: Meals. Additional meal costs not in hotel (e.g., 30 on days 2,3,4,7,9,12,13).
U: Misc. Not used (all 0, except day1:30 in T, but U:0).

Daily Entry Logic:Costs are entered only where applicable for that day's itinerary (e.g., Permits spike on gorilla day, Boat on water activity days).
Implicit rule: Zeros or empties don't affect sums but allow for flexible entry.
No formulas shown in the provided data, but in Excel, these would be manual inputs. For your tool, automate based on itinerary keywords (e.g., if "Gorillas" in itinerary, add permit fee).
Meal plan (V) correlates with Meals column: BB/HB days have lower/no additional Meals costs, FB have 0 (meals bundled).

3. Category Totals Calculation (Row 20)Label: "Total In USD" in C20.
Values: From D20 to U20, but D20 (7442) is the grand total (explained below). E20 to U20 are column sums from rows 6–19.
Logic for Each Category Total:Each category total = SUM of the column from row 6 to 19 (14 days), treating empties as 0.
Examples:H.Cost (F20: 2116) = SUM(F6:F19) = 80 + 150 + 150 + 180 + 200 + 220 + 160 + 161 + 185 + 240 + 180 + 130 + 80 + 0 = 2116.
Fuel (G20: 500) = SUM(G6:G19) = 500 (day1) + 0 + 0 + 0 + 0 + 0 + 0 + 0 + 0 + 0 + 0 + 80 (day12? Wait, day12:80 in Park Ent., wait G is Fuel: actually day1:500, others mostly 0, but wait sum is 500, so only day1 has fuel? Wait, looking back: day1:80 in F? No:
Wait, correction: day1 Fuel (G6):500? Row6: ...0 (E),80 (F:H.Cost? No wait:
Earlier alignment error: After Accom. (E:0 or empty), then F: H.Cost (varies), G: Fuel (day1:80? Wait no:Let's re-align precisely:
For row6: positions after Hotel (4th): 0 (5th: Accom.), 80 (6th: H.Cost? No, headers: E:Accom., F:H.Cost, G:Fuel.
Row6: after Via Via Lodge,0 (Accom.),80 (H.Cost),500 (Fuel),0 (Park Ent.),100 (Ziwa? Headers: Park Ent is H, Ziwa I, Permits J.
Headers post-Accom (E): F:H.Cost, G:Fuel, H:Park Ent., I:Ziwa, J:Permits.
So day1: Accom:0, H.Cost:80, Fuel:500, Park Ent:0, Ziwa:100.
Yes, Ziwa:100 on day1, but itinerary is Entebbe, perhaps error or pre-paid.
Anyway, Fuel total 500: yes, only day1 has 500, others 0 except? Day12:80 in Fuel? No, day12 row17: after 130 (H.Cost F),0 (Fuel G),80 (Park Ent H),0 (Ziwa),0 (Permits), etc.
Days with Fuel (G): day1:500, and no others—wait, sum 500 yes.
Park Ent. (H): 80 on days 5,6,7,9,10 (5*80=400), day12:80 (total 480), yes.
Permits (J): day7:260 (chimps?), day11:1600, total 1860.
Walks (K): 50 on day3, day5, day10 (150), but total 100? Wait, total K20:100, so only two 50s? Day3:50, day5:50, day10:0? Day10 row15: after permits 0, walks:0, boat:50? Row15:0,240,0,80,0,0,0,50,50,70...
So walks (K):50 (7th after permits, but positions: after J:permits0, K:0, L:50 (boat), wait.
Let's count precisely for row15: 10,46197,Ishasha -Bwindi,Ichumbi Lodge,0,240,0,80,0,0,0,50,50,70,0,0,0,0,0,0,0,FB1:10,2:46197,3:Ishasha -Bwindi,4:Ichumbi Lodge,5:0 (Accom),6:240 (H.Cost),7:0 (Fuel),8:80 (Park Ent),9:0 (Ziwa),10:0 (Permits),11:0 (Walks),12:50 (Boat),13:50 (Guide All),14:70 (*Car Hire),15:0 (Gifts),16:0 (Fuel2),17:0 (Car Entry),18:0 (Water),19:0 (Emergcy),20:0 (Meals),21:0 (Misc),22:FBSo walks day10:0, boat:50.Total walks (K20:100): look for 50s in K: day3:50 (row8: after permits0, walks50, boat0), day5:50 (row10: after permits0, walks50, boat0), and that's it, 100 yes.Boat (L20:206): day2:50, day7:56, day10:50, day11:0, day12:0, day13:0, day14:50 (row19: after walks0, boat50? Row19:0,0,0,0,0,0,50 (boat),50 (guide),70... yes 50 boat, and another 50? Day14:50 boat.50+56+50+50=206 yes.Similar for others—all are simple vertical sums.

Grand Total Logic (D20: 7442):Grand total = SUM of all category totals (E20 to U20) = 0 (Accom.) + 2116 (H.Cost) + 500 (Fuel) + 480 (Park Ent.) + 100 (Ziwa) + 1860 (Permits) + 100 (Walks) + 206 (Boat) + 700 (Guide All) + 980 (*Car Hire) + 0 (Gifts) + 0 (Fuel2) + 80 (Car Entry) + 50 (Water) + 0 (Emergcy.) + 270 (Meals) + 0 (Misc) = 7442.
Placement under "Hotel" (D20) is arbitrary—likely for visibility. This is the total operational cost for the group.

4. Post-Total Calculations (Rows 21–27)Real Costing Quote (C22:D22: 3721):Logic: Grand total / Number of pax = 7442 / 2 = 3721 (per person operational cost).

Markup Percentage (C23:D23: 0.12):Input value (12%). Applied to grand total, not per person.

Markup Amount (C24:D24: 893.04):Logic: Grand total * Markup % = 7442 * 0.12 = 893.04.
Additional values in row24 (E24:733, F24:7442) seem like artifacts or alternatives (733 might be a miscalculation or prior value; ignore or clarify in tool).

Total in USD (After Markup) (C25:F25: 8335.04):Logic: Grand total + Markup amount = 7442 + 893.04 = 8335.04.

Final Price Per Person (C26:D26: 4167.52):Logic: Total after markup / Number of pax = 8335.04 / 2 = 4167.52.

Total Markup in UGX (C27:D27: 3259596):Logic: Markup amount * Exchange rate = 893.04 * 3650 ≈ 3259596 (exact: 8933650 = 3,259,450; 0.043650=146; total 3,259,596).

Alternative Configurations (Scattered in rows 24–27):These appear as options for variants (e.g., "Sin G & Chimps" meaning "Without Gorilla & Chimps"?, "Con G & Chimps" for "With"). Values like 3,1,4560,4112,0 seem like counts or alternative prices.
Logic: Not directly calculated from main table; likely manual variants. E.g., "Sin G & Chimps,3" might mean base price without those activities at $3/person or something—unclear, but suggests modular pricing (subtract permits/walks for "Sin" versions).
Other: CAR TYPE (e.g., 4X4, BALLON/SHORT, DRONE), GIVEN, Sin/Con Guia ESP (Spanish guide with/without). These could adjust totals (e.g., add drone fee), but no formulas here. In your tool, implement as toggles that modify category costs (e.g., +premium for Spanish guide).

5. Implicit Assumptions and Edge CasesZeros and Empties: Treated as 0 in sums. Logic: Allows sparse data entry without errors.
Group vs. Per-Person: All daily costs are group-level (e.g., car hire is shared), divided only at the end for per-person quote.
No Taxes/Discounts: Not included; add in tool if needed.
Rounding: Values like 893.04 suggest 2-decimal precision; 3259596 is integer (UGX).
Validation: No built-in checks (e.g., for negative values or date consistency). In tool, add guards.
Customization Potential: Categories like Gifts/Emergcy./Misc are placeholders for ad-hoc items. Variants suggest a configurable model (e.g., checkboxes for chimps/gorillas to auto-add permits).

This covers every calculation in the sheet. For your costing tool, map this to a database-driven system: input itinerary days, auto-populate costs based on rules (e.g., if park day, add ent. fee), sum categories, apply markup/exchange, and generate variants. If you provide more sheets or specifics, I can refine further.



Product Requirement Document (PRD) for Safari Costing Tool Refinement1. Document Overview1.1 PurposeThis Product Requirement Document (PRD) outlines the specifications for refining an automated costing tool for safari tours operated by a tour company. The tool is designed to calculate operational costs, apply markups, and generate quotes for customized safaris, primarily for private groups (e.g., residents or international clients). The logic is cloned directly from the provided Excel model ("ENTUGGA UGANDA DEREK USA 14 DAYS MODEL FINAL GIVEN.xlsx" - Sheet1), ensuring identical calculations, structures, and assumptions. This refinement aims to automate manual entries, handle variable itineraries, and support modular variants (e.g., with/without specific activities or guides).The tool will replicate the Excel's additive summation for daily costs, group-to-per-person division, markup application, and currency conversion. All elements from the Excel—such as category sums, grand totals, and alternative configurations—will be preserved in logic, with enhancements for automation (e.g., rule-based cost population based on itinerary keywords).1.2 ScopeIn Scope: Replication of all costing logics (inputs, daily breakdowns, summations, markup, per-person quotes, UGX conversion, and variants). Basic automation for cost entry based on itinerary. Data validation for inputs.
Out of Scope: Full UI/UX design (focus on backend logic); integration with external systems (e.g., CRM, payment gateways); advanced analytics (e.g., profitability reports); multi-currency beyond USD/UGX.
Target Users: Tour company staff (e.g., sales agents, operations managers) creating quotes for safaris.

1.3 Assumptions and ConstraintsAll costs are in USD unless converted to UGX for markup.
Tool assumes group-level costing (shared costs like car hire), divided per pax at the end.
Empties/zeros in cost fields are treated as 0.
Itinerary length is variable (not fixed to 14 days), but logic scales accordingly.
Exchange rate is user-input or configurable (default: 3650 UGX per USD).
Variants (e.g., "Sin G & Chimps") are modular toggles that adjust specific costs.
Constraints: No real-time data fetching (e.g., fuel prices); all rates are predefined or input manually.

1.4 Key TermsPax: Number of participants (integer, min 1).
Markup: Percentage added to operational costs for profit.
Variants: Alternative configurations (e.g., with/without gorilla permits, Spanish guide).
Categories: Expense types (e.g., H.Cost, Fuel, Permits).

2. Functional Requirements2.1 System Architecture OverviewThe tool should be structured as a modular application (e.g., web-based form or desktop app) with:Input Section: Global parameters and daily itinerary entries.
Calculation Engine: Backend logic to sum costs, apply markup, and compute quotes.
Output Section: Display totals, per-person prices, and variants.
Data Model: Use a table-like structure (e.g., database or in-memory array) for daily rows, with columns matching Excel categories.

2.2 Input Requirements2.2.1 Global ParametersNumber of Pax: Integer field (required, default: 2). Logic: Used for dividing group totals to get per-person quotes. Validation: >0.
Exchange Rate (USD to UGX): Decimal field (required, default: 3650). Logic: Only applied to markup amount for UGX conversion. Validation: >0.
Markup Percentage: Decimal field (0-1, e.g., 0.12 for 12%; required, default: 0.12). Logic: Multiplied by grand total to get markup amount.
Safari Details: Fields for start date (date picker), duration (integer days), and title (text, e.g., "DEREK PRIVATE 2 PAX 15 JUNE--28 JUNE 2026").
Variant Toggles: Checkboxes or dropdowns for alternatives:CAR TYPE: Options like "4X4", "BALLON/SHORT", "DRONE" (text input; affects car hire or additional fees).
GUIDE TYPE: "Sin Guia ESP" (without Spanish guide), "Con Guia ESP" (with; adjusts Guide All costs).
ACTIVITY OPTIONS: "Sin G & Chimps" (without Gorilla & Chimps; subtracts related permits/walks/boats), "Con G & Chimps" (with; default). Include counts (e.g., "3" for multiple instances) if needed to multiply fees.
Logic: Toggles modify specific category costs (e.g., "Sin G & Chimps" sets Permits for gorilla/chimps days to 0).

2.2.2 Daily Itinerary InputsStructure: A dynamic table where users add/edit rows (one per day, up to variable duration).
Fields per Day (matching Excel columns):Day Number: Auto-generated integer (1 to N; sequential).
Date: Auto-calculated from start date (add (day-1) days; use date arithmetic).
Itinerary: Text field (e.g., "Euro -Entebbe"). Logic: Parse keywords to auto-populate costs (e.g., if contains "Gorillas", add default Permits value; configurable rules).
Hotel: Text field (e.g., "Via Via Lodge"). Logic: Link to predefined hotel rates (database lookup) to auto-fill H.Cost.
Accom.: Decimal (default 0; for upgrades).
H.Cost: Decimal (hotel/lodge fee; manual or auto from hotel).
Fuel: Decimal (travel fuel; auto if distance calculable from itinerary).
Park Ent.: Decimal (park entrance; auto if itinerary mentions park).
Ziwa: Decimal (Ziwa Rhino fee; activity-specific).
Permits: Decimal (high-value, e.g., 1600 for gorillas; auto based on keywords like "Gorillas" or "Chimps").
Walks: Decimal (guided walks).
Boat: Decimal (boat safaris).
Guide All: Decimal (daily guide allowance; default 50/day if guide included).
*Car Hire: Decimal (vehicle rental; default 70/day).
Gifts: Decimal (default 0; ad-hoc).
Fuel (second): Decimal (default 0; additional fuel, e.g., generator).
Car Entry: Decimal (vehicle park entry).
Water: Decimal (bottled water).
Emergcy.: Decimal (emergency fund; default 0).
Meals: Decimal (additional meals not in hotel).
Misc: Decimal (miscellaneous; default 0).
Meal Plan: Dropdown (BB, HB, FB; informational, influences Meals: e.g., FB sets Meals=0).

Logic for Auto-Population: Use rules engine:Keyword matching: E.g., "Ziwa" in itinerary → Ziwa = default value (configurable, e.g., 100).
Day dependencies: E.g., park days auto-add Park Ent. = 80.
Variant impact: If "Sin G & Chimps", set Permits/Walks/Boat = 0 on relevant days.

Validation: All decimals >=0; warn on missing required fields (e.g., H.Cost if hotel specified).

2.3 Calculation LogicAll calculations mirror Excel: simple sums, multiplications, divisions. Perform in sequence after inputs.2.3.1 Category TotalsFor each category (Accom. to Misc): Sum = SUM(daily values for that category across all days). Treat empties as 0.
Example Logic (pseudocode):

for each category C in [Accom, H.Cost, Fuel, ..., Misc]:
  category_total[C] = sum(daily_row[i][C] for i in 1 to days)  # i=day

2.3.2 Grand Total (Operational Cost)Grand Total = SUM(all category totals).
Logic: Additive across all categories, ensuring no double-counting (e.g., Fuel columns are separate but summed independently before grand total).

2.3.3 Real Costing Quote (Per Person Operational)Real Costing Quote = Grand Total / Pax (round to nearest integer or 0 decimals, as in Excel: 3721).

2.3.4 Markup AmountMarkup Amount = Grand Total * Markup Percentage (round to 2 decimals, e.g., 893.04).

2.3.5 Total After MarkupTotal After Markup = Grand Total + Markup Amount (round to 2 decimals, e.g., 8335.04).

2.3.6 Final Price Per PersonFinal Price Per Person = Total After Markup / Pax (round to 2 decimals, e.g., 4167.52).

2.3.7 Total Markup in UGXTotal Markup UGX = Markup Amount * Exchange Rate (round to integer, e.g., 3259596).

2.3.8 Variant CalculationsFor each variant (e.g., "Sin G & Chimps"):Clone base calculations but modify inputs: E.g., subtract gorilla/chimps-related costs (Permits=0, related Walks/Boats=0).
Compute separate grand total, markup, etc.
Display as alternatives (e.g., "PRICE 1: 4167.52", "Sin G & Chimps: X").

Logic: Use flags to zero-out or adjust specific categories/days. Include multipliers (e.g., if "3" for chimps, multiply relevant fees).

2.3.9 Date HandlingDates: Start from user-input start date; increment by 1 day each row. Use for reference only (no seasonal adjustments unless added later).

2.4 Output RequirementsDisplay Format: Table mimicking Excel (daily breakdown + totals row).
Summaries:Total in USD (grand total).
Real Costing Quote (per pax).
Markup Amount (USD and UGX).
Total After Markup (group and per pax).
Variant Prices: List with descriptions (e.g., "Con Guia ESP: 4112").

Export: Option to export to Excel/PDF with same structure.
Error Handling: Show warnings (e.g., "Pax=0 invalid"), prevent negative totals.

3. Non-Functional RequirementsPerformance: Handle up to 30-day itineraries instantly (simple math).
Security: Store rates securely if database used; no sensitive data assumed.
Usability: Intuitive form; auto-calculate on input change.
Tech Stack Suggestions: Python (for logic, with Pandas for tables), or Excel VBA macro for quick prototype; web: React/Flask.

4. Testing and ValidationUnit Tests: Verify each calculation (e.g., sum categories, markup).
End-to-End Test: Input sample Excel data; output must match exactly (e.g., grand total 7442).
Edge Cases: 1 pax, 0 markup, empty days, variant toggles.

5. Appendix5.1 Sample Data MappingUse the provided Excel as test case: Replicate inputs to get identical outputs.5.2 Future EnhancementsAPI for rate lookups (e.g., hotel database).
Multi-currency support.
Graphical itinerary timeline.

This PRD provides a complete blueprint for implementation, ensuring fidelity to the original Excel logic. If additional details or iterations are needed, provide feedback.

