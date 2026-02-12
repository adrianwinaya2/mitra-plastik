from rest_framework import viewsets, status
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.db import transaction as db_transaction
from django.utils import timezone
from .models import Transaction, TransactionItem
from .serializers import TransactionSerializer, TransactionCreateSerializer
from products.models import Product
import uuid


class TransactionViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Transaction.objects.prefetch_related('items').all()
    serializer_class = TransactionSerializer

    def get_queryset(self):
        qs = Transaction.objects.prefetch_related('items').all()
        tx_type = self.request.query_params.get('type', '')
        if tx_type:
            qs = qs.filter(transaction_type=tx_type)
        return qs


@api_view(['POST'])
def create_transaction(request):
    serializer = TransactionCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    try:
        with db_transaction.atomic():
            now = timezone.now()
            invoice_prefix = 'INV' if data['transaction_type'] == 'sale' else 'PUR'
            invoice_number = f"{invoice_prefix}-{now.strftime('%Y%m%d%H%M%S')}-{uuid.uuid4().hex[:6].upper()}"

            tx = Transaction.objects.create(
                transaction_type=data['transaction_type'],
                invoice_number=invoice_number,
                notes=data.get('notes', ''),
                client_id=data.get('client_id', ''),
            )

            total = 0
            for item_data in data['items']:
                product = Product.objects.select_for_update().get(id=item_data['product_id'])
                qty = int(item_data['quantity'])
                price = int(item_data.get('price', product.price))
                subtotal = price * qty

                if data['transaction_type'] == 'sale':
                    if product.stock < qty:
                        raise ValueError(f"Stok {product.name} tidak cukup. Tersisa {product.stock}.")
                    product.stock -= qty
                else:
                    product.stock += qty

                product.save()

                TransactionItem.objects.create(
                    transaction=tx,
                    product=product,
                    product_name=product.name,
                    product_sku=product.sku,
                    quantity=qty,
                    price=price,
                    subtotal=subtotal,
                )
                total += subtotal

            tx.total_amount = total
            tx.save()

        tx.refresh_from_db()
        return Response(TransactionSerializer(tx).data, status=status.HTTP_201_CREATED)

    except Product.DoesNotExist:
        return Response({'error': 'Produk tidak ditemukan.'}, status=status.HTTP_400_BAD_REQUEST)
    except ValueError as e:
        return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
def sync_transactions(request):
    transactions_data = request.data.get('transactions', [])
    results = []

    for tx_data in transactions_data:
        if Transaction.objects.filter(client_id=tx_data.get('client_id', '')).exists():
            results.append({'client_id': tx_data.get('client_id'), 'status': 'already_synced'})
            continue

        serializer = TransactionCreateSerializer(data=tx_data)
        if serializer.is_valid():
            try:
                with db_transaction.atomic():
                    data = serializer.validated_data
                    now = timezone.now()
                    invoice_prefix = 'INV' if data['transaction_type'] == 'sale' else 'PUR'
                    invoice_number = f"{invoice_prefix}-{now.strftime('%Y%m%d%H%M%S')}-{uuid.uuid4().hex[:6].upper()}"

                    tx = Transaction.objects.create(
                        transaction_type=data['transaction_type'],
                        invoice_number=invoice_number,
                        notes=data.get('notes', ''),
                        client_id=data.get('client_id', ''),
                        synced=True,
                    )

                    total = 0
                    for item_data in data['items']:
                        product = Product.objects.select_for_update().get(id=item_data['product_id'])
                        qty = int(item_data['quantity'])
                        price = int(item_data.get('price', product.price))
                        subtotal = price * qty

                        if data['transaction_type'] == 'sale':
                            if product.stock < qty:
                                raise ValueError(f"Stok {product.name} tidak cukup.")
                            product.stock -= qty
                        else:
                            product.stock += qty
                        product.save()

                        TransactionItem.objects.create(
                            transaction=tx,
                            product=product,
                            product_name=product.name,
                            product_sku=product.sku,
                            quantity=qty,
                            price=price,
                            subtotal=subtotal,
                        )
                        total += subtotal

                    tx.total_amount = total
                    tx.save()

                results.append({'client_id': tx_data.get('client_id'), 'status': 'synced'})
            except Exception as e:
                results.append({'client_id': tx_data.get('client_id'), 'status': 'error', 'message': str(e)})
        else:
            results.append({'client_id': tx_data.get('client_id'), 'status': 'error', 'message': serializer.errors})

    return Response({'results': results})
