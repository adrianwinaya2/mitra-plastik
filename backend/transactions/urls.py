from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import TransactionViewSet, create_transaction, sync_transactions

router = DefaultRouter()
router.register(r'transactions', TransactionViewSet)

urlpatterns = [
    path('transactions/create/', create_transaction, name='create-transaction'),
    path('transactions/sync/', sync_transactions, name='sync-transactions'),
    path('', include(router.urls)),
]
