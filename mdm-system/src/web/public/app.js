// Configuration
const API_URL = 'http://localhost:3000/api';
let currentUser = null;
let authToken = null;

// Users database (en production, utilisez une vraie DB)
const USERS = {
  admin: { username: 'admin', password: 'password', role: 'admin' },
  client: { username: 'client', password: 'password', role: 'client' }
};

// Login
document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;

  const user = USERS[username];
  if (user && user.password === password) {
    currentUser = user;
    authToken = 'Bearer mock-token-' + user.role; // En production, utilisez un vrai JWT
    
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('mainApp').style.display = 'block';
    
    initApp();
  } else {
    showLoginAlert('Identifiants incorrects', 'error');
  }
});

function showLoginAlert(message, type) {
  const alertDiv = document.getElementById('loginAlert');
  alertDiv.innerHTML = `<div class="alert alert-${type}">${message}</div>`;
  setTimeout(() => alertDiv.innerHTML = '', 3000);
}

function logout() {
  currentUser = null;
  authToken = null;
  document.getElementById('loginScreen').style.display = 'block';
  document.getElementById('mainApp').style.display = 'none';
  document.getElementById('username').value = '';
  document.getElementById('password').value = '';
}

// Initialize App
async function initApp() {
  document.getElementById('userName').textContent = currentUser.username;
  const roleSpan = document.getElementById('userRole');
  roleSpan.textContent = currentUser.role.toUpperCase();
  roleSpan.className = `badge badge-${currentUser.role}`;

  // Show/hide admin features
  const adminElements = document.querySelectorAll('.admin-only');
  adminElements.forEach(el => {
    el.style.display = currentUser.role === 'admin' ? 'block' : 'none';
  });

  await loadData();
  setupForms();
}

// Load all data
async function loadData() {
  await Promise.all([
    loadProducts(),
    loadTypologies(),
    loadMedia(),
    updateStats()
  ]);
}

// Update stats
async function updateStats() {
  try {
    const [products, typologies, media] = await Promise.all([
      fetch(`${API_URL}/products`).then(r => r.json()),
      fetch(`${API_URL}/typologies`).then(r => r.json()),
      fetch(`${API_URL}/media`).then(r => r.json())
    ]);

    document.getElementById('statProducts').textContent = Array.isArray(products) ? products.length : 0;
    document.getElementById('statTypologies').textContent = Array.isArray(typologies) ? typologies.length : 0;
    document.getElementById('statMedia').textContent = Array.isArray(media) ? media.length : 0;
  } catch (error) {
    console.error('Error updating stats:', error);
  }
}

// Load Products
async function loadProducts() {
  const container = document.getElementById('productsContainer');
  
  try {
    const response = await fetch(`${API_URL}/products`);
    const products = await response.json();

    if (!Array.isArray(products) || products.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📦</div>
          <p>Aucun produit pour le moment</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `<div class="product-grid"></div>`;
    const grid = container.querySelector('.product-grid');

    products.forEach(product => {
      const card = document.createElement('div');
      card.className = 'product-card';
      
      let attributesHtml = '';
      if (product.attributes && Object.keys(product.attributes).length > 0) {
        attributesHtml = '<div class="product-attributes">';
        for (const [key, value] of Object.entries(product.attributes)) {
          attributesHtml += `
            <div class="attribute">
              <span class="attribute-key">${key}:</span>
              <span class="attribute-value">${value}</span>
            </div>
          `;
        }
        attributesHtml += '</div>';
      }

      card.innerHTML = `
        ${currentUser.role === 'admin' ? `
          <button class="btn btn-primary btn-small" onclick="editProduct('${product.id}')" 
                  style="position: absolute; top: 10px; right: 10px; padding: 5px 10px; font-size: 12px;">
            ✏️
          </button>
        ` : ''}
        <h3>${product.name}</h3>
        <div class="ean">EAN: ${product.eanCode}</div>
        <div style="color: #667eea; font-size: 12px; margin-bottom: 10px;">
          Typologie: ${product.typologyId}
        </div>
        ${attributesHtml}
        ${currentUser.role === 'admin' ? `
          <div class="actions">
            <button class="btn btn-danger btn-small" onclick="deleteProduct('${product.id}')">
              🗑️ Supprimer
            </button>
          </div>
        ` : ''}
      `;
      
      grid.appendChild(card);
    });
  } catch (error) {
    console.error('Error loading products:', error);
    container.innerHTML = `<div class="alert alert-error">Erreur: ${error.message}</div>`;
  }
}

// Load Typologies
async function loadTypologies() {
  const container = document.getElementById('typologiesContainer');
  
  try {
    const response = await fetch(`${API_URL}/typologies`);
    const typologies = await response.json();

    // Update select in product form
    const select = document.getElementById('productTypologySelect');
    select.innerHTML = '<option value="">Sélectionner...</option>';
    
    if (Array.isArray(typologies)) {
      typologies.forEach(typo => {
        const option = document.createElement('option');
        option.value = typo.id;
        option.textContent = typo.name;
        select.appendChild(option);
      });
    }

    if (!Array.isArray(typologies) || typologies.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📋</div>
          <p>Aucune typologie pour le moment</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `<div class="product-grid"></div>`;
    const grid = container.querySelector('.product-grid');

    typologies.forEach(typo => {
      const card = document.createElement('div');
      card.className = 'product-card';
      
      let attrsHtml = '<div class="product-attributes">';
      if (typo.attributeDefinitions && Array.isArray(typo.attributeDefinitions)) {
        typo.attributeDefinitions.forEach(attr => {
          attrsHtml += `
            <div class="attribute">
              <span class="attribute-key">${attr.label} (${attr.type}):</span>
              <span class="attribute-value">${attr.required ? '✅ Requis' : '⭕ Optionnel'}</span>
            </div>
          `;
        });
      }
      attrsHtml += '</div>';

      card.innerHTML = `
        ${currentUser.role === 'admin' ? `
          <button class="btn btn-primary btn-small" onclick="editTypology('${typo.id}')" 
                  style="position: absolute; top: 10px; right: 10px; padding: 5px 10px; font-size: 12px;">
            ✏️
          </button>
        ` : ''}
        <h3>${typo.name}</h3>
        <div class="ean">ID: ${typo.id}</div>
        ${attrsHtml}
      `;
      
      grid.appendChild(card);
    });
  } catch (error) {
    console.error('Error loading typologies:', error);
    container.innerHTML = `<div class="alert alert-error">Erreur: ${error.message}</div>`;
  }
}

// Load Media
async function loadMedia() {
  const container = document.getElementById('mediaContainer');
  
  try {
    const response = await fetch(`${API_URL}/media`);
    const mediaList = await response.json();

    if (!Array.isArray(mediaList) || mediaList.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🖼️</div>
          <p>Aucun média pour le moment</p>
        </div>
      `;
      return;
    }

    container.innerHTML = `<div class="product-grid"></div>`;
    const grid = container.querySelector('.product-grid');

    mediaList.forEach(media => {
      const card = document.createElement('div');
      card.className = 'product-card';
      
      card.innerHTML = `
        ${currentUser.role === 'admin' ? `
          <button class="btn btn-primary btn-small" onclick="editMedia('${media.id}')" 
                  style="position: absolute; top: 10px; right: 10px; padding: 5px 10px; font-size: 12px;">
            ✏️
          </button>
        ` : ''}
        <h3>${media.title || media.originalFilename || media.fileName}</h3>
        <div class="ean">Format: ${media.format} | Taille: ${formatBytes(media.fileSize || 0)}</div>
        ${media.metadata && media.metadata.eanCode ? `<div style="color: #51cf66; font-size: 12px;">🔗 EAN: ${media.metadata.eanCode}</div>` : ''}
        ${media.metadata && media.metadata.skuCode ? `<div style="color: #51cf66; font-size: 12px;">🔗 SKU: ${media.metadata.skuCode}</div>` : ''}
        ${media.description ? `<p style="font-size: 13px; color: #666; margin-top: 10px;">${media.description}</p>` : ''}
      `;
      
      grid.appendChild(card);
    });
  } catch (error) {
    console.error('Error loading media:', error);
    container.innerHTML = `<div class="alert alert-error">Erreur: ${error.message}</div>`;
  }
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// Tab Switching
function switchTab(tabName) {
  // Update tab buttons
  document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
  event.target.classList.add('active');

  // Update tab content
  document.querySelectorAll('.tab-content').forEach(content => {
    content.classList.remove('active');
  });
  document.getElementById(`${tabName}Tab`).classList.add('active');
}

// Modal Management
function openModal(modalName) {
  const modalId = `modal${modalName.charAt(0).toUpperCase() + modalName.slice(1)}`;
  document.getElementById(modalId).classList.add('active');
  
  // Initialize attribute fields for typology modal
  if (modalName === 'createTypology') {
    initializeTypologyForm();
  }
}

function closeModal(modalName) {
  document.getElementById(`modal${modalName.charAt(0).toUpperCase() + modalName.slice(1)}`).classList.remove('active');
}

// Initialize Typology Form with one attribute field
function initializeTypologyForm() {
  const container = document.getElementById('attributesList');
  container.innerHTML = '';
  addAttributeField();
}

// Add dynamic attribute field
let attributeCounter = 0;
function addAttributeField() {
  attributeCounter++;
  const container = document.getElementById('attributesList');
  
  const attributeDiv = document.createElement('div');
  attributeDiv.className = 'attribute-field-group';
  attributeDiv.style.cssText = 'border: 2px solid #e0e0e0; padding: 15px; border-radius: 8px; margin-bottom: 15px; position: relative;';
  attributeDiv.id = `attribute-${attributeCounter}`;
  
  attributeDiv.innerHTML = `
    <button type="button" onclick="removeAttributeField(${attributeCounter})" 
            style="position: absolute; top: 10px; right: 10px; background: #ff6b6b; color: white; border: none; border-radius: 50%; width: 25px; height: 25px; cursor: pointer; font-size: 16px;">
      ×
    </button>
    
    <div class="form-group">
      <label>Clé de l'attribut</label>
      <input type="text" class="attr-key" required placeholder="Ex: couleur">
    </div>
    
    <div class="form-group">
      <label>Label (affiché)</label>
      <input type="text" class="attr-label" required placeholder="Ex: Couleur">
    </div>
    
    <div class="form-group">
      <label>Type</label>
      <select class="attr-type" required onchange="toggleEnumValues(${attributeCounter})">
        <option value="STRING">Texte (STRING)</option>
        <option value="NUMBER">Nombre (NUMBER)</option>
        <option value="BOOLEAN">Vrai/Faux (BOOLEAN)</option>
        <option value="ENUM">Liste de choix (ENUM)</option>
      </select>
    </div>
    
    <div class="form-group enum-values-${attributeCounter}" style="display: none;">
      <label>Valeurs possibles (séparées par des virgules)</label>
      <input type="text" class="attr-enum-values" placeholder="Ex: Rouge, Bleu, Vert">
    </div>
    
    <div class="form-group">
      <label style="display: flex; align-items: center; gap: 10px;">
        <input type="checkbox" class="attr-required" style="width: auto;">
        Attribut obligatoire
      </label>
    </div>
  `;
  
  container.appendChild(attributeDiv);
}

function removeAttributeField(id) {
  const element = document.getElementById(`attribute-${id}`);
  if (element) {
    element.remove();
  }
}

function toggleEnumValues(id) {
  const select = document.querySelector(`#attribute-${id} .attr-type`);
  const enumDiv = document.querySelector(`.enum-values-${id}`);
  
  if (select && enumDiv) {
    enumDiv.style.display = select.value === 'ENUM' ? 'block' : 'none';
  }
}

// Setup Forms
function setupForms() {
  // Create Product Form
  document.getElementById('createProductForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const typologyId = formData.get('typologyId');
    
    // Get dynamic attributes
    const attributes = {};
    const dynamicInputs = document.querySelectorAll('#dynamicAttributes input, #dynamicAttributes select');
    dynamicInputs.forEach(input => {
      if (input.value) {
        // Convert to proper type
        let value = input.value;
        if (input.type === 'number') {
          value = parseFloat(value);
        } else if (input.type === 'checkbox') {
          value = input.checked;
        }
        attributes[input.name] = value;
      }
    });

    const productData = {
      name: formData.get('name'),
      eanCode: formData.get('eanCode'),
      typologyId: typologyId,
      attributes: attributes
    };

    try {
      const response = await fetch(`${API_URL}/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': authToken
        },
        body: JSON.stringify(productData)
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Erreur lors de la création');
      }

      showAlert('Produit créé avec succès !', 'success');
      closeModal('createProduct');
      e.target.reset();
      document.getElementById('dynamicAttributes').innerHTML = '';
      await loadData();
    } catch (error) {
      showAlert(error.message, 'error');
    }
  });

  // Listen to typology selection change
  document.getElementById('productTypologySelect').addEventListener('change', async (e) => {
    const typologyId = e.target.value;
    if (!typologyId) {
      document.getElementById('dynamicAttributes').innerHTML = '';
      return;
    }

    try {
      const response = await fetch(`${API_URL}/typologies/${typologyId}`);
      const typology = await response.json();

      let html = '<h3 style="margin: 20px 0 10px 0;">Attributs spécifiques</h3>';
      
      typology.attributeDefinitions.forEach(attr => {
        html += `
          <div class="form-group">
            <label>${attr.label} ${attr.required ? '*' : ''}</label>
            ${attr.type === 'ENUM' ? `
              <select name="${attr.key}" ${attr.required ? 'required' : ''}>
                <option value="">Sélectionner...</option>
                ${attr.enumValues.map(val => `<option value="${val}">${val}</option>`).join('')}
              </select>
            ` : `
              <input type="${attr.type === 'NUMBER' ? 'number' : 'text'}" 
                     name="${attr.key}" 
                     ${attr.required ? 'required' : ''}>
            `}
          </div>
        `;
      });

      document.getElementById('dynamicAttributes').innerHTML = html;
    } catch (error) {
      console.error('Error loading typology:', error);
    }
  });

  // Create Typology Form
  document.getElementById('createTypologyForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const name = formData.get('name');
    
    // Collect all attributes from dynamic fields
    const attributeDefinitions = [];
    const attributeGroups = document.querySelectorAll('.attribute-field-group');
    
    attributeGroups.forEach(group => {
      const key = group.querySelector('.attr-key').value;
      const label = group.querySelector('.attr-label').value;
      const type = group.querySelector('.attr-type').value;
      const required = group.querySelector('.attr-required').checked;
      
      const attrDef = {
        key: key,
        label: label,
        type: type,
        required: required
      };
      
      // Add enum values if type is ENUM
      if (type === 'ENUM') {
        const enumValuesStr = group.querySelector('.attr-enum-values').value;
        attrDef.enumValues = enumValuesStr.split(',').map(v => v.trim()).filter(v => v);
      }
      
      attributeDefinitions.push(attrDef);
    });
    
    if (attributeDefinitions.length === 0) {
      showAlert('Ajoutez au moins un attribut', 'error');
      return;
    }

    const typologyData = {
      name: name,
      attributeDefinitions: attributeDefinitions
    };

    try {
      const response = await fetch(`${API_URL}/typologies`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': authToken
        },
        body: JSON.stringify(typologyData)
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Erreur lors de la création');
      }

      showAlert('Typologie créée avec succès !', 'success');
      closeModal('createTypology');
      e.target.reset();
      await loadData();
    } catch (error) {
      showAlert(error.message, 'error');
    }
  });

  // Upload Media Form
  document.getElementById('uploadMediaForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const formData = new FormData(e.target);

    try {
      const response = await fetch(`${API_URL}/media`, {
        method: 'POST',
        headers: {
          'Authorization': authToken
        },
        body: formData
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Erreur lors de l\'upload');
      }

      showAlert('Média uploadé avec succès !', 'success');
      closeModal('uploadMedia');
      e.target.reset();
      await loadData();
    } catch (error) {
      showAlert(error.message, 'error');
    }
  });
}

// Alert System
function showAlert(message, type) {
  const container = document.getElementById('alertContainer');
  const alert = document.createElement('div');
  alert.className = `alert alert-${type}`;
  alert.textContent = message;
  container.appendChild(alert);
  
  setTimeout(() => {
    alert.remove();
  }, 3000);
}

// Edit/Delete Product (Admin only)
async function editProduct(id) {
  showAlert('Fonction en développement', 'success');
}

async function editTypology(id) {
  showAlert('Fonction en développement', 'success');
}

async function editMedia(id) {
  showAlert('Fonction en développement', 'success');
}

async function deleteProduct(id) {
  if (!confirm('Êtes-vous sûr de vouloir supprimer ce produit ?')) return;
  
  try {
    const response = await fetch(`${API_URL}/products/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': authToken
      }
    });

    if (!response.ok) {
      throw new Error('Erreur lors de la suppression');
    }

    showAlert('Produit supprimé avec succès !', 'success');
    await loadData();
  } catch (error) {
    showAlert(error.message, 'error');
  }
}

// Close modals on outside click
document.querySelectorAll('.modal').forEach(modal => {
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.classList.remove('active');
    }
  });
});
