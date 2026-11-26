using KStore.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace KStore.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }
    public DbSet<User> Users => Set<User>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<CartItem> CartItems => Set<CartItem>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();

    protected override void OnModelCreating(ModelBuilder mb)
    {
        mb.Entity<Order>().Property(o => o.Total).HasPrecision(12, 2);
        mb.Entity<OrderItem>().Property(i => i.Price).HasPrecision(12, 2);
        mb.Entity<Product>().Property(p => p.Price).HasPrecision(12, 2);
        mb.Entity<User>().HasIndex(u => u.Username).IsUnique();
    }
}