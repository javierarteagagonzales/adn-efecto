const state = {
    connected: false,
    address: '',
    balance: 2.5,
    gasSpent: 0,
    txCount: 0,
    blockCount: 0,
    pending: [],
    blockHeight: 19342,
};

const gasLimits = {
    matricula: 45000,
    asistencia: 30000,
    certificado: 80000,
};

const txTypeLabels = {
    matricula: 'Pago de matrícula',
    asistencia: 'Registro de asistencia',
    certificado: 'Emisión de certificado NFT',
};

const connectButton = document.getElementById('connectWallet');
const resetButton = document.getElementById('resetSim');
const walletAddress = document.getElementById('walletAddress');
const walletBalance = document.getElementById('walletBalance');
const walletStatus = document.getElementById('walletStatus');
const txForm = document.getElementById('txForm');
const txType = document.getElementById('txType');
const txAmount = document.getElementById('txAmount');
const gasPrice = document.getElementById('gasPrice');
const gasLimit = document.getElementById('gasLimit');
const gasFee = document.getElementById('gasFee');
const formStatus = document.getElementById('formStatus');
const txLog = document.getElementById('txLog');
const blocksList = document.getElementById('blocksList');
const blocksCount = document.getElementById('blocksCount');
const txCount = document.getElementById('txCount');
const gasSpent = document.getElementById('gasSpent');

const formatEth = (value) => value.toFixed(4);
const formatAddress = (address) => `${address.slice(0, 6)}...${address.slice(-4)}`;

const updateWallet = () => {
    walletAddress.textContent = state.address ? formatAddress(state.address) : '0x---- ---- ---- ----';
    walletBalance.textContent = state.balance.toFixed(2);
    walletStatus.textContent = state.connected ? 'Conectado' : 'Desconectado';
    walletStatus.classList.toggle('connected', state.connected);
};

const updateMetrics = () => {
    blocksCount.textContent = state.blockCount;
    txCount.textContent = state.txCount;
    gasSpent.textContent = formatEth(state.gasSpent);
};

const updateGasPreview = () => {
    const type = txType.value;
    const limit = gasLimits[type] || 0;
    const price = Number(gasPrice.value);
    const fee = (limit * price) / 1e9;
    gasLimit.textContent = limit;
    gasFee.textContent = `${formatEth(fee)} ETH`;
};

const createHash = () => `0x${crypto.getRandomValues(new Uint8Array(20)).reduce((acc, val) => acc + val.toString(16).padStart(2, '0'), '')}`;

const renderLogItem = (tx) => {
    const item = document.createElement('div');
    item.className = 'log-item';
    item.innerHTML = `
        <strong>${txTypeLabels[tx.type]}</strong><br>
        Hash: ${formatAddress(tx.hash)}<br>
        Monto: ${tx.amount.toFixed(2)} ETH · Fee: ${formatEth(tx.fee)} ETH
    `;
    return item;
};

const renderBlock = (block) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'block';
    wrapper.innerHTML = `
        <header>
            <span>Bloque #${block.number}</span>
            <span>${block.txs.length} txs</span>
        </header>
        <ul>
            ${block.txs.map((tx) => `<li>${txTypeLabels[tx.type]} · ${tx.amount.toFixed(2)} ETH</li>`).join('')}
        </ul>
    `;
    return wrapper;
};

const mineBlockIfNeeded = () => {
    if (state.pending.length < 3) {
        return;
    }
    const txs = state.pending.splice(0, 3);
    const block = {
        number: state.blockHeight + state.blockCount + 1,
        txs,
    };
    state.blockCount += 1;
    blocksList.querySelector('.muted')?.remove();
    blocksList.prepend(renderBlock(block));
};

const resetSimulation = () => {
    state.connected = false;
    state.address = '';
    state.balance = 2.5;
    state.gasSpent = 0;
    state.txCount = 0;
    state.blockCount = 0;
    state.pending = [];

    updateWallet();
    updateMetrics();
    updateGasPreview();

    txLog.innerHTML = '<p class="muted">Aquí verás los registros en tiempo real.</p>';
    blocksList.innerHTML = '<p class="muted">Aún no se han minado bloques. Envía 3 transacciones para generar el primero.</p>';
    formStatus.textContent = 'Conecta tu billetera para comenzar.';
};

connectButton.addEventListener('click', () => {
    if (!state.connected) {
        state.connected = true;
        state.address = createHash();
        formStatus.textContent = 'Billetera conectada. Puedes enviar transacciones.';
    } else {
        formStatus.textContent = 'Tu billetera ya está conectada.';
    }
    updateWallet();
});

resetButton.addEventListener('click', () => {
    resetSimulation();
});

[txType, gasPrice].forEach((input) => input.addEventListener('input', updateGasPreview));

updateGasPreview();
updateWallet();
updateMetrics();

if (txForm) {
    txForm.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!state.connected) {
            formStatus.textContent = 'Necesitas conectar tu billetera antes de enviar.';
            return;
        }

        const amount = Number(txAmount.value);
        const type = txType.value;
        const limit = gasLimits[type] || 0;
        const price = Number(gasPrice.value);
        const fee = (limit * price) / 1e9;
        const total = amount + fee;

        if (!amount || amount <= 0) {
            formStatus.textContent = 'Ingresa un monto válido en ETH.';
            return;
        }

        if (total > state.balance) {
            formStatus.textContent = 'Saldo insuficiente. Ajusta el monto o la tarifa de gas.';
            return;
        }

        const tx = {
            hash: createHash(),
            type,
            amount,
            fee,
        };

        state.balance -= total;
        state.gasSpent += fee;
        state.txCount += 1;
        state.pending.push(tx);

        txLog.querySelector('.muted')?.remove();
        txLog.prepend(renderLogItem(tx));
        mineBlockIfNeeded();
        updateWallet();
        updateMetrics();

        formStatus.textContent = 'Transacción enviada. Esperando confirmación de nodos.';
        txAmount.value = amount.toFixed(2);
    });
}

resetSimulation();
