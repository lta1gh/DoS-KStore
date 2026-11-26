namespace KStore.Api.Models;
public class Order
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User User { get; set; } = null!;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public string Status { get; set; } = "Created"; // Created, Cancelled, Collecting, Collected, Purchased
    public string PaymentMethod { get; set; } = "Cash"; // Cash | Card (оба в магазине)
    public decimal Total { get; set; }
    public List<OrderItem> Items { get; set; } = new();
}