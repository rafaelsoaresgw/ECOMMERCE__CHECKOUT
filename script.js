document.addEventListener('DOMContentLoaded', () => {
    const checkoutForm = document.getElementById('checkoutForm');
    const paymentMethodRadios = document.querySelectorAll('input[name="paymentMethod"]');
    const creditCardFields = document.getElementById('creditCardFields');
    const paymentResultSection = document.getElementById('paymentResultSection');
    const paymentResultMessage = document.getElementById('paymentResultMessage');
    const qrCodeContainer = document.getElementById('qrCodeContainer');
    const boletoLinkContainer = document.getElementById('boletoLinkContainer');
    const pixCopyPasteLink = document.getElementById('pixCopyPasteLink');


    // Função para mostrar/esconder campos de cartão de crédito e resultados
    function updatePaymentUI() {
        const selectedMethod = document.querySelector('input[name="paymentMethod"]:checked').value;

        // Esconde todos os resultados de pagamento anteriores
        paymentResultSection.style.display = 'none';
        qrCodeContainer.style.display = 'none';
        boletoLinkContainer.style.display = 'none';
        pixCopyPasteLink.style.display = 'none';
        qrCodeContainer.innerHTML = ''; // Limpa o QR Code anterior
        boletoLinkContainer.innerHTML = ''; // Limpa o link do boleto anterior


        if (selectedMethod === 'credito') {
            creditCardFields.style.display = 'block';
            // Campos de cartão são obrigatórios apenas se selecionado
            creditCardFields.querySelectorAll('input').forEach(input => input.setAttribute('required', 'true'));
        } else {
            creditCardFields.style.display = 'none';
            creditCardFields.querySelectorAll('input').forEach(input => input.removeAttribute('required'));
        }
    }

    // Adiciona event listeners aos rádios de método de pagamento
    paymentMethodRadios.forEach(radio => {
        radio.addEventListener('change', updatePaymentUI);
    });

    // Chama a função ao carregar a página para definir o estado inicial
    updatePaymentUI();

    checkoutForm.addEventListener('submit', async (event) => {
        event.preventDefault(); // Impede o envio padrão do formulário

        // Limpa os resultados anteriores antes de um novo envio
        paymentResultSection.style.display = 'none';
        qrCodeContainer.style.display = 'none';
        boletoLinkContainer.style.display = 'none';
        pixCopyPasteLink.style.display = 'none';
        qrCodeContainer.innerHTML = '';
        boletoLinkContainer.innerHTML = '';

        const nome = document.getElementById('nome').value;
        const email = document.getElementById('email').value;
        const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;

        // Dados de endereço (adicionados ao HTML, então também pegamos aqui para o backend)
        const cep = document.getElementById('cep').value;
        const endereco = document.getElementById('endereco').value;
        const numero = document.getElementById('numero').value;
        const complemento = document.getElementById('complemento').value;
        const bairro = document.getElementById('bairro').value;
        const cidade = document.getElementById('cidade').value;
        const estado = document.getElementById('estado').value;


        const orderData = {
            nome: nome,
            email: email,
            paymentMethod: paymentMethod,
            // Adiciona os dados de endereço ao objeto orderData
            address: {
                zip_code: cep,
                street_name: endereco,
                street_number: numero,
                neighborhood: bairro,
                city: cidade,
                federal_unit: estado,
                complement: complemento // Adicionado aqui
            }
        };

        // Adicione dados do cartão se o método for crédito (apenas para simulação no backend)
        if (paymentMethod === 'credito') {
            orderData.cardNumber = document.getElementById('cardNumber').value;
            orderData.cardHolderName = document.getElementById('cardHolderName').value;
            orderData.expiryDate = document.getElementById('expiryDate').value;
            orderData.cvv = document.getElementById('cvv').value;
        }

        try {
            const response = await fetch('/process-checkout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(orderData)
            });

            const result = await response.json();

            paymentResultSection.style.display = 'block'; // Mostra a seção de resultados
            paymentResultMessage.textContent = result.message;

            if (response.ok) {
                if (result.paymentInfo) {
                    if (result.paymentInfo.qr_code_base64) {
                        // Exibe o QR Code Pix
                        const qrCodeData = result.paymentInfo.qr_code_base64;
                        const pixLink = result.paymentInfo.qr_code; // O qr_code em si já é o valor para copiar e colar

                        const qrCodeImg = document.createElement('img');
                        qrCodeImg.src = `data:image/png;base64,${qrCodeData}`;
                        qrCodeImg.alt = "QR Code para Pagamento Pix";
                        qrCodeImg.style.maxWidth = '200px';
                        qrCodeContainer.appendChild(qrCodeImg);
                        qrCodeContainer.style.display = 'block';

                        // Adiciona a linha "copia e cola"
                        pixCopyPasteLink.innerHTML = `<strong>Código Pix Copia e Cola:</strong><br>${pixLink} <button onclick="navigator.clipboard.writeText('${pixLink}')">Copiar</button>`;
                        pixCopyPasteLink.style.display = 'block';

                    } else if (result.paymentInfo.ticket_url) {
                        // Exibe o link do Boleto
                        const boletoLink = result.paymentInfo.ticket_url;
                        boletoLinkContainer.innerHTML = `<a href="${boletoLink}" target="_blank" class="btn-boleto">Abrir Boleto</a>`;
                        boletoLinkContainer.style.display = 'block';
                    }
                }
                checkoutForm.reset();
                updatePaymentUI(); // Reseta a UI para o estado inicial
            } else {
                // Em caso de erro, a mensagem já estará em paymentResultMessage
                // Esconde containers específicos de sucesso
                qrCodeContainer.style.display = 'none';
                boletoLinkContainer.style.display = 'none';
                pixCopyPasteLink.style.display = 'none';
            }
        } catch (error) {
            console.error('Erro de rede ou no servidor:', error);
            paymentResultSection.style.display = 'block';
            paymentResultMessage.textContent = 'Ocorreu um erro inesperado ao processar o pedido. Tente novamente.';
            qrCodeContainer.style.display = 'none';
            boletoLinkContainer.style.display = 'none';
            pixCopyPasteLink.style.display = 'none';
        }
    });
});