let billets = [];
let indexModification = null;

const prixBillet = {
  VIP: 40000,
  Invitation: 20000,
  "Fan Zone": 6000
};

const stockBillets = {
  VIP: 100,
  Invitation: 200,
  "Fan Zone": 5000,
  Total: 5300
};

// Chargement initial
const billetsStockes = localStorage.getItem("billets");
if (billetsStockes) {
  billets = JSON.parse(billetsStockes);
}

// Onglets
document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    const tab = btn.getAttribute("data-tab");
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    document.querySelectorAll(".tab-content").forEach(content => content.classList.remove("active"));
    document.getElementById(tab).classList.add("active");
  });
});

// Montant + stock
function calculerMontantEtStock() {
  const type = document.getElementById("type_billet").value;
  const nombre = parseInt(document.getElementById("nombre_billets").value, 10);
  const montant = document.getElementById("montant");

  montant.value = (type && !isNaN(nombre)) ? prixBillet[type] * nombre : "";

  const totalActuel = billets.filter(b => b.type === type).reduce((sum, b) => sum + b.nombre, 0);
  const restant = stockBillets[type] - totalActuel;
  document.getElementById("stockRestant").textContent = `Stock restant : ${restant}`;
}

document.getElementById("type_billet").addEventListener("change", calculerMontantEtStock);
document.getElementById("nombre_billets").addEventListener("input", calculerMontantEtStock);

// Soumission formulaire
document.getElementById("billetForm").addEventListener("submit", function (e) {
  e.preventDefault();

  const billet = {
    nom: document.getElementById("nom").value,
    contact: document.getElementById("contact").value,
    lieu: document.getElementById("lieu").value,
    type: document.getElementById("type_billet").value,
    nombre: parseInt(document.getElementById("nombre_billets").value),
    payee: document.getElementById("payee").value,
    paiement: document.getElementById("date_paiement").value,
    livraison: document.getElementById("date_livraison").value
  };

  const totalActuel = billets.filter(b => b.type === billet.type).reduce((sum, b) => sum + b.nombre, 0);
  if (totalActuel + billet.nombre > stockBillets[billet.type]) {
    alert("Stock insuffisant pour ce type de billet !");
    return;
  }

  if (indexModification !== null) {
    billets[indexModification] = billet;
    indexModification = null;
  } else {
    billets.push(billet);
  }

  localStorage.setItem("billets", JSON.stringify(billets));
  this.reset();
  document.getElementById("submitBtn").textContent = "Ajouter";
  calculerMontantEtStock();
  updateTable();
  updateStats();
  updatePaiementTables();
});

// Modifier
window.modifierBillet = function(index) {
  const b = billets[index];
  document.getElementById("nom").value = b.nom;
  document.getElementById("contact").value = b.contact;
  document.getElementById("lieu").value = b.lieu;
  document.getElementById("type_billet").value = b.type;
  document.getElementById("nombre_billets").value = b.nombre;
  document.getElementById("payee").value = b.payee;
  document.getElementById("date_paiement").value = b.paiement;
  document.getElementById("date_livraison").value = b.livraison;
  indexModification = index;
  calculerMontantEtStock();

  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  document.querySelector('[data-tab="formTab"]').classList.add("active");
  document.querySelectorAll(".tab-content").forEach(content => content.classList.remove("active"));
  document.getElementById("formTab").classList.add("active");
  document.getElementById("submitBtn").textContent = "Modifier";
};

// Supprimer
window.supprimerBillet = function(index) {
  if (confirm("Supprimer ce billet ?")) {
    billets.splice(index, 1);
    localStorage.setItem("billets", JSON.stringify(billets));
    updateTable();
    updateStats();
    updatePaiementTables();
  }
};

// Marquer comme payé
window.marquerCommePaye = function(index) {
  billets[index].paiement = new Date().toISOString().split("T")[0];
  billets[index].payee = "paye";
  localStorage.setItem("billets", JSON.stringify(billets));
  updateTable();
  updateStats();
  updatePaiementTables();
};

// Mise à jour tableau principal
function updateTable() {
  const tbody = document.querySelector("#billetsTable tbody");
  tbody.innerHTML = "";
  const filtre = document.getElementById("filtreType").value;
  const recherche = document.getElementById("searchInput").value.toLowerCase();

  billets.forEach((b, i) => {
    if ((filtre === "Tous" || b.type === filtre) && b.nom.toLowerCase().includes(recherche)) {
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${b.nom}</td>
        <td>${b.type}</td>
        <td>${b.nombre}</td>
        <td>${b.lieu}</td>
        <td>${b.payee}</td>
        <td>${b.livraison}</td>
        <td>
          <button onclick="modifierBillet(${i})">Modifier</button>
          <button onclick="marquerCommePaye(${i})">Payé</button>
          <button onclick="supprimerBillet(${i})">Supprimer</button>
        </td>
      `;
      tbody.appendChild(row);
    }
  });
}

// Statistiques
function updateStats() {
  const stats = {
    VIP: { payes: 0, nonPayes: 0 },
    Invitation: { payes: 0, nonPayes: 0 },
    "Fan Zone": { payes: 0, nonPayes: 0 }
  };

  billets.forEach(b => {
    const cible = stats[b.type];
    if (!cible) return;
    if (b.paiement && b.paiement.trim() !== "") {
      cible.payes += b.nombre;
    } else {
      cible.nonPayes += b.nombre;
    }
  });

  let totalPayes = 0, totalNonPayes = 0, montantPayes = 0, montantNonPayes = 0;

  for (const type in stats) {
    const p = stats[type].payes;
    const np = stats[type].nonPayes;
    const prix = prixBillet[type];

    document.getElementById(`stat${type.replace(" ", "")}Payes`).textContent = p;
    document.getElementById(`stat${type.replace(" ", "")}NonPayes`).textContent = np;
    document.getElementById(`montant${type.replace(" ", "")}Payes`).textContent = (p * prix).toLocaleString();
    document.getElementById(`montant${type.replace(" ", "")}NonPayes`).textContent = (np * prix).toLocaleString();
    document.getElementById(`stock${type.replace(" ", "")}`).textContent = stockBillets[type] - (p + np);

    totalPayes += p;
    totalNonPayes += np;
    montantPayes += p * prix;
    montantNonPayes += np * prix;
  }

  document.getElementById("statTotalPayes").textContent = totalPayes;
  document.getElementById("statTotalNonPayes").textContent = totalNonPayes;
  document.getElementById("montantTotalPayes").textContent = montantPayes.toLocaleString();
  document.getElementById("montantTotalNonPayes").textContent = montantNonPayes.toLocaleString();
  document.getElementById("stockTotal").textContent = stockBillets.Total - (totalPayes + totalNonPayes);
}

// Séparation payées / non payées
function updatePaiementTables() {
  const tbodyPayees = document.querySelector("#tablePayees tbody");
  const tbodyNonPayees = document.querySelector("#tableNonPayees tbody");
  tbodyPayees.innerHTML = "";
  tbodyNonPayees.innerHTML = "";

  billets.forEach(b => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${b.nom}</td>
      <td>${b.contact}</td>
      <td>${b.type}</td>
      <td>${b.nombre}</td>
      <td>${b.lieu}</td>
      <td>${b.paiement}</td>
      <td>${b.livraison}</td>
    `;
    if (b.paiement && b.paiement.trim() !== "") {
      tbodyPayees.appendChild(row);
    } else {
      tbodyNonPayees.appendChild(row);
    }
  });
}

// Export CSV
document.getElementById("exportCSV").addEventListener("click", () => {
  const headers = ["Nom", "Type", "Nombre", "Lieu", "Payée", "Paiement", "Livraison"];
  const rows = billets.map(b => [b.nom, b.type, b.nombre, b.lieu, b.payee, b.paiement, b.livraison]);
  const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", "billets.csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
});

// Import CSV
document.getElementById("importCSV").addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (e) {
    const lines = e.target.result.split("\n").slice(1);
    lines.forEach(line => {
      const [nom, type, nombre, lieu, payee, paiement, livraison] = line.split(",");
      if (nom && type && nombre && lieu && payee && paiement && livraison) {
        billets.push({
          nom: nom.trim(),
          type: type.trim(),
          nombre: parseInt(nombre.trim()),
          lieu: lieu.trim(),
          payee: payee.trim(),
          paiement: paiement.trim(),
          livraison: livraison.trim(),
          contact: "" // à compléter si besoin
        });
      }
    });
    localStorage.setItem("billets", JSON.stringify(billets));
    updateTable();
    updateStats();
    updatePaiementTables();
  };
  reader.readAsText(file);
});

// Réinitialiser recherche
document.getElementById("resetSearch").addEventListener("click", () => {
  document.getElementById("searchInput").value = "";
  document.getElementById("filtreType").value = "Tous";
  updateTable();
});

// Recherche et filtre
document.getElementById("searchInput").addEventListener("input", updateTable);
document.getElementById("filtreType").addEventListener("change", updateTable);

// Chargement initial
updateTable();
updateStats();
updatePaiementTables();
