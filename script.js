// DOM Elements
const ipInput = document.getElementById('ip-address');
const cidrInput = document.getElementById('cidr');
const cidrSlider = document.getElementById('cidr-slider');
const cidrDisplay = document.getElementById('cidr-display');
const subnetMaskInput = document.getElementById('subnet-mask');
const calculateBtn = document.getElementById('calculate-btn');
const clearBtn = document.getElementById('clear-btn');
const results = document.getElementById('results');
const methodBtns = document.querySelectorAll('.method-btn');
const cidrInputGroup = document.getElementById('cidr-input');
const maskInputGroup = document.getElementById('mask-input');

let inputMethod = 'cidr';

// Event Listeners
methodBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        methodBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        inputMethod = btn.dataset.method;
        
        if (inputMethod === 'cidr') {
            cidrInputGroup.classList.remove('hidden');
            maskInputGroup.classList.add('hidden');
        } else {
            cidrInputGroup.classList.add('hidden');
            maskInputGroup.classList.remove('hidden');
        }
    });
});

cidrSlider.addEventListener('input', (e) => {
    const value = e.target.value;
    cidrInput.value = value;
    cidrDisplay.textContent = `/${value}`;
});

cidrInput.addEventListener('input', (e) => {
    const value = e.target.value;
    cidrSlider.value = value;
    cidrDisplay.textContent = `/${value}`;
});

calculateBtn.addEventListener('click', calculate);
clearBtn.addEventListener('click', clearResults);

ipInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') calculate();
});

// Validation Functions
function isValidIP(ip) {
    const parts = ip.split('.');
    if (parts.length !== 4) return false;
    
    return parts.every(part => {
        const num = parseInt(part);
        return num >= 0 && num <= 255 && part === num.toString();
    });
}

function isValidSubnetMask(mask) {
    if (!isValidIP(mask)) return false;
    
    const binary = mask.split('.').map(octet => 
        parseInt(octet).toString(2).padStart(8, '0')
    ).join('');
    
    // Valid subnet mask has consecutive 1s followed by consecutive 0s
    return /^1*0*$/.test(binary);
}

// Conversion Functions
function ipToInt(ip) {
    return ip.split('.').reduce((int, octet) => 
        (int << 8) + parseInt(octet), 0) >>> 0;
}

function intToIp(int) {
    return [
        (int >>> 24) & 255,
        (int >>> 16) & 255,
        (int >>> 8) & 255,
        int & 255
    ].join('.');
}

function cidrToMask(cidr) {
    const mask = ~(2 ** (32 - cidr) - 1);
    return intToIp(mask);
}

function maskToCidr(mask) {
    const binary = mask.split('.').map(octet => 
        parseInt(octet).toString(2).padStart(8, '0')
    ).join('');
    return binary.split('1').length - 1;
}

function ipToBinary(ip) {
    return ip.split('.').map(octet => 
        parseInt(octet).toString(2).padStart(8, '0')
    ).join('.');
}

// IP Class Functions
function getIPClass(ip) {
    const firstOctet = parseInt(ip.split('.')[0]);
    
    if (firstOctet >= 1 && firstOctet <= 126) return 'A';
    if (firstOctet >= 128 && firstOctet <= 191) return 'B';
    if (firstOctet >= 192 && firstOctet <= 223) return 'C';
    if (firstOctet >= 224 && firstOctet <= 239) return 'D (Multicast)';
    if (firstOctet >= 240 && firstOctet <= 255) return 'E (Reserved)';
    return 'Invalid';
}

function getIPType(ip) {
    const firstOctet = parseInt(ip.split('.')[0]);
    const secondOctet = parseInt(ip.split('.')[1]);
    
    // Private ranges
    if (firstOctet === 10) return 'Private (Class A)';
    if (firstOctet === 172 && secondOctet >= 16 && secondOctet <= 31) return 'Private (Class B)';
    if (firstOctet === 192 && secondOctet === 168) return 'Private (Class C)';
    
    // Loopback
    if (firstOctet === 127) return 'Loopback';
    
    // APIPA
    if (firstOctet === 169 && secondOctet === 254) return 'APIPA (Link-local)';
    
    return 'Public';
}

// Calculation Function
function calculate() {
    const ip = ipInput.value.trim();
    
    // Validate IP
    if (!isValidIP(ip)) {
        alert('Please enter a valid IP address (e.g., 192.168.1.1)');
        return;
    }
    
    let subnetMask;
    let cidr;
    
    if (inputMethod === 'cidr') {
        cidr = parseInt(cidrInput.value);
        if (cidr < 0 || cidr > 32) {
            alert('CIDR must be between 0 and 32');
            return;
        }
        subnetMask = cidrToMask(cidr);
    } else {
        subnetMask = subnetMaskInput.value.trim();
        if (!isValidSubnetMask(subnetMask)) {
            alert('Please enter a valid subnet mask (e.g., 255.255.255.0)');
            return;
        }
        cidr = maskToCidr(subnetMask);
    }
    
    // Calculate network information
    const ipInt = ipToInt(ip);
    const maskInt = ipToInt(subnetMask);
    const wildcardInt = ~maskInt >>> 0;
    
    const networkInt = ipInt & maskInt;
    const broadcastInt = networkInt | wildcardInt;
    const firstHostInt = networkInt + 1;
    const lastHostInt = broadcastInt - 1;
    
    const networkAddr = intToIp(networkInt);
    const broadcastAddr = intToIp(broadcastInt);
    const firstHost = intToIp(firstHostInt);
    const lastHost = intToIp(lastHostInt);
    const wildcardMask = intToIp(wildcardInt);
    
    const totalHosts = 2 ** (32 - cidr);
    const usableHosts = cidr === 31 ? 2 : (cidr === 32 ? 1 : totalHosts - 2);
    
    // Display results
    document.getElementById('result-ip').textContent = ip;
    document.getElementById('result-class').textContent = getIPClass(ip);
    document.getElementById('result-type').textContent = getIPType(ip);
    document.getElementById('result-binary').textContent = ipToBinary(ip);
    
    document.getElementById('result-network').textContent = networkAddr;
    document.getElementById('result-broadcast').textContent = broadcastAddr;
    document.getElementById('result-first-host').textContent = firstHost;
    document.getElementById('result-last-host').textContent = lastHost;
    
    document.getElementById('result-mask').textContent = subnetMask;
    document.getElementById('result-wildcard').textContent = wildcardMask;
    document.getElementById('result-cidr').textContent = `${networkAddr}/${cidr}`;
    document.getElementById('result-total-hosts').textContent = totalHosts.toLocaleString();
    document.getElementById('result-usable-hosts').textContent = usableHosts.toLocaleString();
    document.getElementById('result-mask-binary').textContent = ipToBinary(subnetMask);
    
    // Show results
    results.classList.remove('hidden');
    results.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function clearResults() {
    ipInput.value = '';
    cidrInput.value = '24';
    cidrSlider.value = '24';
    cidrDisplay.textContent = '/24';
    subnetMaskInput.value = '255.255.255.0';
    results.classList.add('hidden');
    ipInput.focus();
}

// Load with example on page load
window.addEventListener('load', () => {
    calculate();
});
