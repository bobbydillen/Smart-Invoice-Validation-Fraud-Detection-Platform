document.addEventListener('DOMContentLoaded', () => {
    
    // --- Application 1: Billing Form Submission --- 
    const generateForm = document.getElementById('generateForm');
    const generationResult = document.getElementById('generationResult');
    
    generateForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // Build Data Payload mapping the Next.js `create-bill-form.tsx` schema
        const buyer = {
            name: document.getElementById('buyerName').value,
            gstNumber: document.getElementById('buyerGst').value,
            address: document.getElementById('buyerAddress').value,
            state: document.getElementById('buyerState').value,
            stateCode: document.getElementById('buyerStateCode').value
        };

        const qty = parseFloat(document.getElementById('itemQty').value) || 0;
        const rate = parseFloat(document.getElementById('itemRate').value) || 0;
        const gstPct = parseFloat(document.getElementById('itemGst').value) || 0;

        const items = [{
            name: document.getElementById('itemName').value,
            hsnCode: "1234",
            quantity: qty,
            rate: rate,
            gstPercentage: gstPct
        }];

        // Calculations replicating Next.js logic
        const subtotal = qty * rate;
        const taxAmount = (subtotal * gstPct) / 100;
        
        // Demo logic: If State Code is 29 (Karnataka), it's IntraState (CGST + SGST). Else IGST.
        const isIntraState = buyer.stateCode === "29";
        const taxes = { cgst: 0, sgst: 0, igst: 0 };
        
        if (isIntraState) {
            taxes.cgst = taxAmount / 2;
            taxes.sgst = taxAmount / 2;
        } else {
            taxes.igst = taxAmount;
        }
        
        const totalAmount = subtotal + taxes.cgst + taxes.sgst + taxes.igst;

        try {
            const response = await fetch('/api/invoice/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ buyer, items, subtotal, taxes, totalAmount, isIntraState })
            });

            const data = await response.json();
            
            if (response.ok) {
                // Display result
                document.getElementById('resRefId').innerText = data.referenceNumber;
                document.getElementById('resTimestamp').innerText = new Date(data.timestamp).toLocaleString();
                document.getElementById('resQrCode').src = data.qrCodeDataUri;
                
                generationResult.classList.remove('hidden');
            } else {
                alert('Generation Failed: ' + data.message);
            }
        } catch (err) {
            console.error(err);
            alert('Error connecting to server.');
        }
    });

    // Copy reference ID convenience
    document.getElementById('copyRefBtn').addEventListener('click', () => {
        const refId = document.getElementById('resRefId').innerText;
        navigator.clipboard.writeText(refId);
        const scanInput = document.getElementById('scanRefId');
        scanInput.value = refId;
        
        // Visual feedback
        const btn = document.getElementById('copyRefBtn');
        btn.innerText = "Copied & Pasted!";
        setTimeout(() => btn.innerText = "Copy Reference ID", 2000);
    });


    // --- Application 2: Verification Scanner ---
    const verifyForm = document.getElementById('verifyForm');
    const verificationResult = document.getElementById('verificationResult');
    
    verifyForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const refId = document.getElementById('scanRefId').value.trim();
        if(!refId) return;

        try {
            const response = await fetch(`/api/invoice/verify/${refId}`);
            const data = await response.json();
            
            verificationResult.classList.remove('hidden');
            const statusBanner = document.getElementById('statusBanner');
            const detailsDiv = document.getElementById('invoiceDetails');
            
            if (response.ok) {
                // Authentic Invoice matched
                statusBanner.className = 'status-banner status-success';
                statusBanner.innerHTML = 'VALID: Authentic Govt. Record';
                
                const inv = data.data;
                detailsDiv.innerHTML = `
                    <div style="font-weight:600; font-size: 1rem; margin-bottom: 1rem;">Invoice #${inv.invoiceId}</div>
                    
                    <div class="detail-row">
                        <span class="detail-label">Customer Name</span>
                        <span class="detail-value">${inv.buyer.name}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Customer Address</span>
                        <span class="detail-value">${inv.buyer.address}, ${inv.buyer.state}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Buyer GSTIN</span>
                        <span class="detail-value">${inv.buyer.gstNumber}</span>
                    </div>
                    
                    <div class="totals-section">
                        <div class="totals-row">
                            <span>Subtotal</span>
                            <span>₹${inv.subtotal.toLocaleString("en-IN")}</span>
                        </div>
                        ${inv.isIntraState ? `
                        <div class="totals-row">
                            <span>CGST</span>
                            <span>₹${inv.taxes.cgst.toLocaleString("en-IN", {maximumFractionDigits:2})}</span>
                        </div>
                        <div class="totals-row">
                            <span>SGST</span>
                            <span>₹${inv.taxes.sgst.toLocaleString("en-IN", {maximumFractionDigits:2})}</span>
                        </div>` : `
                        <div class="totals-row">
                            <span>IGST</span>
                            <span>₹${inv.taxes.igst.toLocaleString("en-IN", {maximumFractionDigits:2})}</span>
                        </div>`}
                        <div class="totals-row bold">
                            <span>Total Amount</span>
                            <span>₹${inv.totalAmount.toLocaleString("en-IN", {maximumFractionDigits:2})}</span>
                        </div>
                    </div>
                `;
            } else {
                // Fraud/Invalid
                statusBanner.className = 'status-banner status-error';
                statusBanner.innerHTML = 'ALERT: Unregistered / Fake Reference ID';
                
                detailsDiv.innerHTML = `
                    <div class="detail-row">
                        <span class="detail-label">Scanned Ref</span>
                        <span class="detail-value monospaced">${refId}</span>
                    </div>
                    <div class="detail-row">
                        <span class="detail-label">Error</span>
                        <span class="detail-value">No DB record found</span>
                    </div>
                `;
            }

        } catch (err) {
            console.error(err);
            alert('Error connecting to verification server.');
        }
    });
});
