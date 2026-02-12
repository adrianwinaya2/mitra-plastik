from rest_framework import serializers
from .models import Transaction, TransactionItem


class TransactionItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = TransactionItem
        fields = '__all__'
        read_only_fields = ['transaction']


class TransactionSerializer(serializers.ModelSerializer):
    items = TransactionItemSerializer(many=True, read_only=True)

    class Meta:
        model = Transaction
        fields = '__all__'


class TransactionCreateSerializer(serializers.Serializer):
    transaction_type = serializers.ChoiceField(choices=['sale', 'purchase'])
    notes = serializers.CharField(required=False, default='', allow_blank=True)
    client_id = serializers.CharField(required=False, default='', allow_blank=True)
    items = serializers.ListField(child=serializers.DictField())

    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError("Minimal 1 item diperlukan.")
        for item in value:
            if 'product_id' not in item or 'quantity' not in item:
                raise serializers.ValidationError("Setiap item harus memiliki product_id dan quantity.")
            if int(item['quantity']) <= 0:
                raise serializers.ValidationError("Quantity harus lebih dari 0.")
        return value
