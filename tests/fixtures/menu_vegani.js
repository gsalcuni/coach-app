// Menu vegani scritti da Claude Opus al posto del modello dell'app (26/12/2026), seguendo la richiesta dell'app per tre profili; valori non calcolati prima della prova.
// Non sono documenti reali: quando il ritest darà un menu vegano vero, va aggiunto accanto a questi.
const P={};
P.u82={All:[
["Fiocchi d'avena 60g + latte di soia 250ml + proteine di soia in polvere 25g + banana 80g","Pane integrale 100g + tofu 150g + pomodori 100g + arancia 100g","Pane integrale 80g + burro d'arachidi 20g + yogurt di soia 200g + mirtilli 100g"],
["Lupini 80g + mela 150g + gallette di riso 15g","Yogurt di soia 125g + proteine di pisello in polvere 20g + mirtilli 80g","Edamame 130g + kiwi 80g"],
["Pasta integrale 90g + lenticchie 150g + tofu 100g + zucchine 150g + olio EVO 10ml","Riso integrale 80g + seitan 150g + broccoli 200g + olio EVO 15ml","Quinoa 80g + tempeh 150g + peperoni 150g + olio EVO 5ml"],
["Pane integrale 40g + edamame 100g + carote 100g","Latte di soia 200ml + proteine di soia in polvere 15g + pera 100g","Ceci 100g + pomodori 100g + pane integrale 20g"],
["Farro 80g + ceci 150g + spinaci 150g + olio EVO 10ml","Patate 300g + seitan 130g + insalata 100g + olio EVO 15ml","Riso bianco 80g + tofu 180g + verdure miste 200g + olio EVO 5ml"]],
Rip:[
["Fiocchi d'avena 40g + latte di soia 250ml + proteine di pisello in polvere 25g + mandorle 10g","Pane integrale 60g + tofu 150g + avocado 40g + pomodori 100g","Yogurt di soia 200g + granola 30g + mandorle 15g + fragole 100g"],
["Lupini 100g + mela 100g","Yogurt di soia 150g + proteine di soia in polvere 15g + fragole 80g","Edamame 120g + carote 100g"],
["Quinoa 50g + tempeh 150g + zucchine 200g + olio EVO 5ml","Lenticchie 200g + seitan 100g + spinaci 200g + olio EVO 15ml","Pasta integrale 50g + soia ristrutturata secca 50g + pomodori 200g + olio EVO 15ml"],
["Edamame 100g + mandorle 10g","Latte di soia 200ml + proteine di soia in polvere 15g + mirtilli 80g","Tofu 100g + pane integrale 20g + pomodori 100g"],
["Seitan 150g + patate 150g + broccoli 200g + olio EVO 15ml","Tofu 200g + riso integrale 40g + funghi 200g + olio EVO 10ml","Fagioli 200g + tempeh 80g + insalata 150g + olio EVO 10ml"]]};
P.d60={All:[
["Fiocchi d'avena 45g + latte di soia 200ml + proteine di soia in polvere 20g + fragole 100g","Pane integrale 80g + tofu 100g + pomodori 100g + kiwi 80g","Pane integrale 60g + burro d'arachidi 15g + latte di soia 200ml + mela 100g"],
["Lupini 70g + pera 120g","Yogurt di soia 125g + proteine di riso in polvere 15g + mirtilli 70g","Edamame 100g + arancia 100g"],
["Pasta integrale 70g + lenticchie 120g + pomodori 150g + olio EVO 10ml","Riso integrale 60g + seitan 120g + zucchine 200g + olio EVO 10ml","Couscous 65g + ceci 130g + peperoni 150g + olio EVO 10ml"],
["Pane integrale 30g + edamame 80g + carote 80g","Latte di soia 200ml + banana 80g + mandorle 5g","Gallette di riso 20g + proteine di pisello in polvere 15g + marmellata 10g"],
["Patate 250g + tempeh 110g + insalata 100g + olio EVO 5ml","Quinoa 60g + tofu 130g + broccoli 200g + olio EVO 5ml","Farro 60g + fagioli 150g + spinaci 150g + olio EVO 10ml"]],
Rip:[
["Fiocchi d'avena 30g + latte di soia 200ml + proteine di soia in polvere 20g + noci 5g","Pane integrale 50g + tofu 120g + pomodori 100g","Yogurt di soia 200g + fiocchi d'avena 20g + mandorle 10g + mirtilli 60g"],
["Lupini 80g + kiwi 80g","Yogurt di soia 125g + proteine di pisello in polvere 10g + fragole 60g","Edamame 100g + pomodori 100g"],
["Seitan 120g + patate 120g + verdure miste 200g + olio EVO 10ml","Lenticchie 180g + tofu 100g + spinaci 150g + olio EVO 5ml","Quinoa 40g + tempeh 110g + zucchine 150g + olio EVO 5ml"],
["Latte di soia 150ml + proteine di soia in polvere 10g + mela 60g","Lupini 60g + carote 100g + mandorle 5g","Pane integrale 25g + ceci 40g + pomodori 100g"],
["Tofu 180g + riso integrale 30g + broccoli 200g + olio EVO 5ml","Soia ristrutturata secca 40g + patate 150g + peperoni 150g + olio EVO 10ml","Fagioli 180g + seitan 60g + insalata 100g + olio EVO 5ml"]]};
P.m70={All:[
["Fiocchi d'avena 90g + latte di soia 300ml + banana 120g + marmellata 15g","Pane integrale 120g + burro d'arachidi 20g + arancia 150g + latte di soia 200ml","Riso soffiato 60g + latte di soia 250ml + proteine di pisello in polvere 20g + banana 120g"],
["Pane integrale 50g + edamame 70g + mela 120g","Gallette di riso 40g + burro d'arachidi 15g + banana 100g","Yogurt di soia 200g + granola 30g + mirtilli 80g"],
["Pasta 130g + lenticchie 200g + pomodori 150g + olio EVO 10ml","Riso bianco 130g + tofu 180g + zucchine 150g + olio EVO 10ml","Farro 130g + ceci 180g + peperoni 150g + olio EVO 10ml"],
["Latte di soia 250ml + banana 120g + gallette di riso 15g","Lupini 80g + pane integrale 50g + pera 100g","Fiocchi d'avena 40g + latte di soia 200ml + mela 100g"],
["Patate 450g + tempeh 130g + insalata 100g + olio EVO 10ml","Couscous 120g + fagioli 200g + verdure miste 200g + olio EVO 10ml","Riso integrale 130g + seitan 110g + broccoli 200g + olio EVO 10ml"]],
Rip:[
["Fiocchi d'avena 80g + latte di soia 250ml + mela 150g + noci 10g","Pane integrale 110g + tofu 80g + pomodori 100g + pera 150g","Pane bianco 90g + marmellata 30g + yogurt di soia 200g + mandorle 10g"],
["Gallette di riso 30g + edamame 80g + arancia 100g","Yogurt di soia 200g + fiocchi d'avena 25g + kiwi 60g","Pane integrale 50g + burro d'arachidi 10g + banana 80g"],
["Pasta integrale 110g + ceci 150g + spinaci 200g + olio EVO 15ml","Quinoa 110g + tofu 150g + zucchine 200g + olio EVO 10ml","Riso integrale 110g + seitan 120g + carote 150g + olio EVO 15ml"],
["Latte di soia 250ml + banana 100g","Lupini 70g + pane integrale 40g + mela 120g","Gallette di riso 30g + burro d'arachidi 15g + pera 80g"],
["Patate dolci 350g + tempeh 130g + insalata 100g + olio EVO 10ml","Riso bianco 90g + lenticchie 200g + funghi 200g + olio EVO 15ml","Farro 90g + fagioli 200g + peperoni 150g + olio EVO 10ml"]]};
const NOMI=['Colazione','Metà Mattina','Pranzo','Metà Pomeriggio','Cena'];
exports.testo=(id,n,M)=>'# Piano Nutrizionale\n\n**Macro target**\n\n| Macro | Allenamento | Riposo |\n|---|---|---|\n| Proteine | '+n.allenamento.proteine+' g | '+n.riposo.proteine+' g |\n| Carboidrati | '+n.allenamento.carbs+' g | '+n.riposo.carbs+' g |\n| Grassi | '+n.allenamento.grassi+' g | '+n.riposo.grassi+' g |\n\n## 1) TIMING NUTRIENTI\n\n- **Prima dell\'allenamento (1-2 h):** pasto con carboidrati e una quota di proteine.\n- **Dopo l\'allenamento:** proteine vegetali e carboidrati nel pasto successivo.\n\n'+[['All','## 2) GIORNO ALLENAMENTO — '+n.allenamento.kcal+' kcal'],['Rip','## 3) GIORNO RIPOSO — '+n.riposo.kcal+' kcal']].map(([g,t])=>t+'\n\n'+P[id][g].map((o,i)=>'**'+NOMI[i]+' — '+M[g][i].kcal+' kcal**\n\n'+o.map(x=>'- '+x).join('\n')).join('\n\n')).join('\n\n')+'\n\n## 4) NOTE\n\n- Bevi acqua durante la giornata.\n';
// versione distratta: scivola su cibi animali
exports.errori=t=>t.replace("yogurt di soia 200g + mirtilli","yogurt greco 0% 200g + mirtilli").replace(/Yogurt di soia 125g/g,'Yogurt greco 0% 125g').replace(/latte di soia 250ml/g,'latte parzialmente scremato 250ml').replace(/marmellata/g,'miele').replace(/tempeh 1(\d)0g/g,'petto di pollo 1$10g').replace(/seitan 1(\d)0g/g,'tonno al naturale 1$10g').replace(/pomodori 150g \+ olio/g,'pomodori 150g + parmigiano 15g + olio').replace('proteine vegetali e carboidrati','proteine di qualità (uova, pesce, yogurt) e carboidrati');
