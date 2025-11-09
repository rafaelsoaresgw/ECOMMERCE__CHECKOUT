const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
// MUDANÇA AQUI: Importa a classe MercadoPagoConfig e Payment
const { MercadoPagoConfig, Payment } = require('mercadopago'); 

// MUDANÇA AQUI: Nova forma de configurar o Mercado Pago com seu Access Token de TESTE
const client = new MercadoPagoConfig({ accessToken: 'TEST-4591505291510568-110918-def0f4be1391674e8ec0b1d56fd98324-1044501999' });
const payment = new Payment(client); // Cria uma instância de Payment para usar nas requisições

const app = express();
const port = 3000;

// Configura o body-parser para lidar com dados de formulário
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

// Serve arquivos estáticos da pasta raiz (supondo que index.html está na raiz)
app.use(express.static(path.join(__dirname, '/')));

// Rota para a página inicial (seu checkout)
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Rota para processar o checkout
app.post('/process-checkout', async (req, res) => {
    const orderData = req.body;
    console.log('Dados do pedido recebidos no backend:', orderData);

    if (!orderData.nome || !orderData.email || !orderData.paymentMethod) {
        return res.status(400).json({ message: 'Dados incompletos para o pedido.' });
    }

    let paymentStatus = 'Falha';
    let transactionId = null;
    let errorMessage = null;
    let paymentInfo = {}; // Para armazenar QR Code, link, etc.

    try {
        if (orderData.paymentMethod === 'credito') {
            paymentStatus = 'Pagamento com Cartão de Crédito processado (simulado).';
            transactionId = 'CC-SIM-' + Date.now();

        } else if (orderData.paymentMethod === 'pix') {
            // **INTEGRAÇÃO REAL DO PIX COM MERCADO PAGO**
            const payment_data = {
                transaction_amount: 5.00, // VALOR PIX. Ajuste conforme necessário.
                description: 'Pagamento de Teste - E-commerce (PIX)',
                payment_method_id: 'pix',
                payer: {
                    email: orderData.email,
                    first_name: orderData.nome.split(' ')[0] || 'Teste',
                    last_name: orderData.nome.split(' ').slice(1).join(' ') || 'Cliente',
                }
            };

            // MUDANÇA AQUI: Usa a instância 'payment' e a estrutura correta para .create()
            const response = await payment.create({ body: payment_data });

            if (response.status === 'pending') { // O status vem direto no response
                paymentStatus = 'Pix gerado com sucesso. Aguardando pagamento.';
                transactionId = response.id;
                paymentInfo = {
                    qr_code: response.point_of_interaction.transaction_data.qr_code,
                    qr_code_base64: response.point_of_interaction.transaction_data.qr_code_base64,
                    ticket_url: response.point_of_interaction.transaction_data.ticket_url
                };
            } else {
                paymentStatus = 'Erro ao gerar Pix.';
                errorMessage = response.message || 'Erro desconhecido ao gerar Pix.';
            }

        } else if (orderData.paymentMethod === 'boleto') {
            // **INTEGRAÇÃO REAL DO BOLETO COM MERCADO PAGO**
            const payment_data = {
                transaction_amount: 10.00, // VALOR BOLETO. Ajuste conforme necessário.
                description: 'Pagamento de Teste - E-commerce (Boleto)',
                payment_method_id: 'bolbradesco',
                payer: {
                    email: orderData.email,
                    first_name: orderData.nome.split(' ')[0] || 'Teste',
                    last_name: orderData.nome.split(' ').slice(1).join(' ') || 'Cliente',
                    identification: {
                        type: 'CPF', 
                        number: '11111111111' // <<<<<< SUBSTITUA POR UM CPF VÁLIDO PARA TESTES!
                    },
                    address: {
                        zip_code: orderData.address.zip_code,
                        street_name: orderData.address.street_name,
                        street_number: orderData.address.street_number,
                        neighborhood: orderData.address.neighborhood,
                        city: orderData.address.city,
                        federal_unit: orderData.address.federal_unit,
                        complement: orderData.address.complement || '' 
                    }
                }
            };

            // MUDANÇA AQUI: Usa a instância 'payment' e a estrutura correta para .create()
            const response = await payment.create({ body: payment_data });

            if (response.status === 'pending') { // O status vem direto no response
                paymentStatus = 'Boleto gerado com sucesso.';
                transactionId = response.id;
                paymentInfo = {
                    barcode: response.barcode.content,
                    ticket_url: response.transaction_details.external_resource_url
                };
            } else {
                paymentStatus = 'Erro ao gerar Boleto.';
                errorMessage = response.message || 'Erro desconhecido ao gerar Boleto.';
            }
        }
    } catch (error) {
        console.error('Erro ao processar pagamento:', error);
        paymentStatus = 'Erro ao processar pagamento.';
        errorMessage = error.message;
    }

    if (paymentStatus.includes('sucesso') || paymentStatus.includes('gerado')) {
        res.status(200).json({
            message: paymentStatus,
            orderId: 'ORD-' + Date.now(),
            transactionId: transactionId,
            paymentStatus: 'success',
            paymentInfo: paymentInfo
        });
    } else {
        res.status(400).json({
            message: paymentStatus + (errorMessage ? `: ${errorMessage}` : ''),
            paymentStatus: 'failed'
        });
    }
});

// Inicia o servidor
app.listen(port, () => {
    console.log(`Servidor rodando em http://localhost:${port}`);
});