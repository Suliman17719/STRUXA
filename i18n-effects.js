/* STRUXA — Arabic strings for the temperature / lack-of-fit inputs and results. Load after i18n.js. */
(function(){
if(!window.I18N)return;
I18N.add({
'Temperature effect':'تأثير درجة الحرارة',
'ΔT bottom face (°C)':'تغيّر حرارة الوجه السفلي (°م)','ΔT top face (°C)':'تغيّر حرارة الوجه العلوي (°م)','Section depth h (m)':'عمق المقطع h (م)','α (×10⁻⁶ /°C)':'α (×10⁻⁶ /°م)','α (×10⁻⁶/°C)':'α (×10⁻⁶ /°م)',
'Positive ΔT = temperature rise. Only the difference between the two faces bends the beam; a uniform change causes no bending when the supports are free to move axially.':'ΔT الموجب = ارتفاع في درجة الحرارة. الفرق بين الوجهين فقط هو ما يسبّب الانحناء؛ أما التغيّر المنتظم فلا يسبّب انحناءً عندما تكون المساند حرة الحركة محورياً.',
'Temperature and lack of fit':'درجة الحرارة وعدم التطابق (Lack of fit)','ΔT on −n face (°C)':'ΔT للوجه −n (°م)','ΔT on +n face (°C)':'ΔT للوجه +n (°م)','Depth h (m)':'العمق h (م)','Lack of fit δ (m, + = too long)':'عدم التطابق δ (م، + = العضو أطول)',
'Face −n is the lower / right side of the member (from start to end; +n is the left side). Mean ΔT lengthens the member (e₀ = α·ΔT·L + δ); the difference between the faces bends it.':'الوجه −n هو الجهة السفلية / اليمنى للعضو (من البداية إلى النهاية، والوجه +n هو اليسرى). متوسط ΔT يطيل العضو (e₀ = α·ΔT·L + δ) والفرق بين الوجهين يحنيه.',
'ΔT (°C)':'ΔT (°م)','Lack of fit (m)':'عدم التطابق (م)','e₀ (m)':'e₀ (م)','Total elongation (m)':'الاستطالة الكلية (م)','Temperature (±)':'الحرارة (±)',
'ΔT = temperature change (+ = rise); α = thermal expansion coefficient; lack of fit δ = fabrication error (+ = member too long). Free elongation e₀ = α·ΔT·L + δ.':'ΔT = تغيّر درجة الحرارة (+ = ارتفاع)؛ α = معامل التمدد الحراري؛ عدم التطابق δ = خطأ التصنيع (+ = العضو أطول). الاستطالة الحرة e₀ = α·ΔT·L + δ.',
'Temperature effects':'تأثيرات درجة الحرارة','Temperature and lack of fit of members':'درجة الحرارة وعدم تطابق الأعضاء','Temperature change and lack of fit of members':'درجة الحرارة وعدم تطابق الأعضاء',
'ψ from supports and elongations e₀':'ψ من المساند والاستطالات e₀'
});
})();
