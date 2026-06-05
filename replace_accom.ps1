$path = "d:\Entugga Safaris\entugga\app\reservations\page.tsx"
[System.IO.File]::WriteAllText("d:\Entugga Safaris\entugga\app\reservations\page.tsx_bak", [System.IO.File]::ReadAllText($path))
$content = [System.IO.File]::ReadAllText($path)

$newLayout = @'
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                {accomSlots.map((slot, idx) => (
                                    <div key={idx} style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '1.25rem' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <div style={{ width: '24px', height: '24px', background: '#111827', color: '#fff', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 800 }}>{idx + 1}</div>
                                                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#111827' }}>Accommodation</span>
                                            </div>
                                            {accomSlots.length > 1 && (
                                                <button type="button" onClick={() => removeAccomSlot(idx)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '4px', display: 'flex' }}>
                                                    <Trash2 size={16} />
                                                </button>
                                            )}
                                        </div>
                                        <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
                                            <div className="form-group">
                                                <label style={{ fontSize: '0.7rem', fontWeight: 800, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px', display: 'block' }}>Lodge / Camp</label>
                                                <select className="field-input" value={slot.lodge} onChange={e => updateAccomSlot(idx, 'lodge', e.target.value)} style={{ width: '100%', padding: '0.65rem 0.85rem', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '0.85rem', background: '#fff' }}>
                                                    <option value="">— Select —</option>
                                                    {properties.map(p => (
                                                        <option key={p.id} value={p.name}>{p.name}</option>
                                                    ))}
                                                    {slot.lodge && !properties.find(p => p.name === slot.lodge) && (
                                                        <option value={slot.lodge}>{slot.lodge}</option>
                                                    )}
                                                </select>
                                            </div>
                                            <div className="form-group">
                                                <label style={{ fontSize: '0.7rem', fontWeight: 800, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px', display: 'block' }}>Room & Meal Plan</label>
                                                <input className="field-input" value={slot.roomTypes} onChange={e => updateAccomSlot(idx, 'roomTypes', e.target.value)} placeholder="e.g. 2 Dbl, FB" style={{ width: '100%', padding: '0.65rem 0.85rem', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '0.85rem' }} />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
'@

# Regex to find the accom-table-wrap div and its content.
# We match the div open, anything inside (non-greedy), and the closing div.
# We do it twice for both modals.
$pattern = '(?s)<div className="accom-table-wrap">.*?</table>\s*</div>'

$updatedContent = $content -replace $pattern, $newLayout

[System.IO.File]::WriteAllText($path, $updatedContent)
